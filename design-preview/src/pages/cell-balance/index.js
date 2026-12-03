import {createTextElement as text} from "../../foundations/dom.js";
import {createPageHeader} from "../../components/page-header.js";
import {createStandardButton} from "../../components/controls.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {createIcon,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {mountSkeletons} from "../../components/skeleton.js";
import {createTimeLabel} from "../../components/time-label.js";
import {createSerialQueue} from "../../foundations/serial-queue.js";

const STATUS_META=Object.freeze({
  PROCESSING:{label:"Processing",tone:"processing"},
  PAUSE:{label:"Paused",tone:"paused"},
  COMPLETED:{label:"Completed",tone:"completed"},
  CANCEL:{label:"Ended",tone:"ended"}
});
const ACTIVE_STATUSES=new Set(["PROCESSING","PAUSE"]);

function statusMeta(value){
  return STATUS_META[String(value||"").toUpperCase()]||{
    label:String(value||"Unknown").toLowerCase().replace(/^\w/,letter=>letter.toUpperCase()),
    tone:"ended"
  };
}

function taskName(task){
  return task.bcuSn||task.productSn||task.bauSn||task.plantName||"Balance task";
}

function cycleText(task){
  const target=Number(task.targetCount);
  const done=Number(
    task.completedCycles
    ?? ((Number(task.successCount)||0)+(Number(task.failureCount)||0))
  );
  return `${Number.isFinite(done)?done:0}/${Number.isFinite(target)?target:0} cycles`;
}

function createStatusPill(status,{compact=false}={}){
  const meta=statusMeta(status);
  const pill=text("span",["cell-balance-status",compact?"is-compact":""].filter(Boolean).join(" "));
  pill.dataset.status=meta.tone;
  const dot=text("span","cell-balance-status-dot");
  dot.setAttribute("aria-hidden","true");
  pill.append(dot,text("span","cell-balance-status-label",meta.label,"Caption1/Emphasized"));
  pill.setAttribute("aria-label",`Status: ${meta.label}`);
  return pill;
}

export function createCellBalancePage({
  glass,
  repository,
  toast=()=>{},
  onOpenPlant=()=>{},
  resolveTaskTimeZone=null,
  onAccessChange=()=>{},
  onRouteParamsChange=()=>{}
}){
  const element=text("section","cell-balance-view");
  element.id="cell-balance-view";
  const inner=text("div","cell-balance-inner");
  const header=createPageHeader({
    breadcrumb:[{label:"Cell balance",current:true}],
    className:"cell-balance-header"
  });
  const notice=text("div","cell-balance-notice");
  notice.hidden=true;
  notice.setAttribute("role","alert");
  const scrollHost=text("div","cell-balance-scroll-host");
  const viewport=text("div","cell-balance-scroll");
  const content=text("div","cell-balance-content");
  viewport.append(content);
  scrollHost.append(viewport);
  inner.append(header.element,notice,scrollHost);
  element.append(inner);

  const pageScroll=createScrollFeedback({
    host:scrollHost,
    viewport,
    content,
    visibility:"always",
    preserveBottomOnShrink:true,
    bottomInset:10
  });
  const pageButtons=new Set();
  let loaded=false;
  let loading=false;
  let visible=false;
  let destroyed=false;
  let pendingScrollTop=0;
  let lastLoadedAt=0;
  let skeletonSession=null;
  let activeDetail=null;
  let routeParams={};
  let requestedTaskId="";
  const writeQueue=createSerialQueue();
  const pendingTaskIds=new Set();
  const disclosureDisposers=[];
  const groupGenerations={ongoing:0,finished:0};
  const timeZoneRequests=new Map();
  const sectionExpanded={ongoing:true,finished:true};
  const state={
    ongoing:[],
    finished:[],
    access:{canView:false,canRead:false,canWrite:false},
    error:null,
    timeZones:new Map(),
    groups:{
      ongoing:{loading:false,error:null},
      finished:{loading:false,error:null}
    }
  };

  function enqueueOperation(operation){
    return writeQueue.enqueue(operation);
  }

  function syncTaskRoute(taskId){
    const next={...routeParams};
    if(taskId)next.taskId=String(taskId);
    else delete next.taskId;
    requestedTaskId=String(taskId||"");
    routeParams=next;
    onRouteParamsChange(next);
  }

  function taskTimeZone(task){
    const plantId=String(task?.plantId||"");
    return plantId?state.timeZones.get(plantId)||null:null;
  }

  function createTaskTimeLabel(task,value,options={}){
    if(!value){
      return text("span",options.className||"","--",options.typeStyle);
    }
    const timeZone=taskTimeZone(task);
    if(task?.plantId&&resolveTaskTimeZone&&!timeZone){
      return text("span",options.className||"","--",options.typeStyle);
    }
    return createTimeLabel(value,{...options,timeZone:timeZone||undefined});
  }

  async function hydrateTaskTimeZones(tasks){
    if(!resolveTaskTimeZone)return;
    const plantIds=[...new Set(
      tasks.map(task=>String(task?.plantId||"")).filter(Boolean)
    )].filter(plantId=>!state.timeZones.has(plantId));
    const queue=[...plantIds];
    const workers=Array.from({length:Math.min(6,queue.length)},async()=>{
      while(queue.length){
        const plantId=queue.shift();
        let request=timeZoneRequests.get(plantId);
        if(!request){
          request=Promise.resolve(resolveTaskTimeZone(plantId))
            .then(timeZone=>{
              if(timeZone)state.timeZones.set(plantId,timeZone);
            })
            .catch(()=>{})
            .finally(()=>timeZoneRequests.delete(plantId));
          timeZoneRequests.set(plantId,request);
        }
        await request;
      }
    });
    await Promise.all(workers);
  }

  function addPageButton(button){
    pageButtons.add(button);
    glass?.addSurface({host:button,radius:18});
    return button;
  }

  function clearPageButtons(){
    for(const button of pageButtons)glass?.removeSurface(button);
    pageButtons.clear();
  }

  function clearDisclosures(){
    for(const dispose of disclosureDisposers.splice(0))dispose();
  }

  function clearNotice(){
    notice.hidden=true;
    notice.textContent="";
  }

  function showNotice(message){
    notice.textContent=message;
    notice.hidden=false;
  }

  function makeLoadingSection(label){
    const section=text("section","cell-balance-section");
    const heading=text("div","cell-balance-group-header is-loading");
    const disclosure=createIcon("disclosure");
    disclosure.classList.add("cell-balance-disclosure-icon","wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span","cell-balance-group-title",label,"Footnote/Emphasized"),
      text("span","cell-balance-group-count","Loading…","Footnote/Regular")
    );
    const skeleton=text("div","cell-balance-table-skeleton");
    skeleton.dataset.skeleton="table";
    const body=text("div","cell-balance-group-content");
    body.setAttribute("aria-hidden","true");
    body.append(skeleton);
    section.append(heading,body);
    return section;
  }

  function renderLoading(){
    clearPageButtons();
    const ongoing=makeLoadingSection("Ongoing");
    const finished=makeLoadingSection("Finished");
    content.replaceChildren(ongoing,finished);
    skeletonSession?.destroy();
    skeletonSession=mountSkeletons({root:element});
  }

  function renderState({
    title,
    description,
    retry=null
  }){
    clearPageButtons();
    const stateNode=text("div","cell-balance-state");
    const icon=createMaskedIcon(
      opaqueMaskURL("cell-balance.svg"),
      "cell-balance-state-icon"
    );
    stateNode.append(
      icon,
      text("h2","cell-balance-state-title",title,"Headline/Regular"),
      text("p","cell-balance-state-copy",description,"Footnote/Regular")
    );
    if(retry){
      const button=addPageButton(createStandardButton({label:"Retry"}));
      button.classList.add("cell-balance-state-action");
      button.addEventListener("click",retry);
      stateNode.append(button);
    }
    content.replaceChildren(stateNode);
  }

  function renderError(error){
    const message=error?.message||"The balance tasks could not be loaded.";
    renderState({
      title:"Balance tasks unavailable",
      description:`${message} Check the connection and try again.`,
      retry:()=>loadInitial()
    });
  }

  function createTaskButton(task,label,targetStatus,{variant="neutral"}={}){
    const button=addPageButton(createStandardButton({
      label,
      variant,
      className:"cell-balance-task-action"
    }));
    button.disabled=pendingTaskIds.has(task.id);
    button.dataset.taskAction=targetStatus;
    button.addEventListener("click",event=>{
      event.stopPropagation();
      if(targetStatus==="CANCEL"){
        openEndConfirmation(task,button);
        return;
      }
      void runTaskAction(task,targetStatus,{trigger:button});
    });
    return button;
  }

  function createPlantButton(task){
    if(!task.plantId){
      return text("span","cell-balance-plant-name",task.plantName,"Footnote/Regular");
    }
    const button=text("button","cell-balance-plant-link wd-control-state",task.plantName,"Footnote/Regular");
    button.type="button";
    button.title=`Open ${task.plantName}`;
    button.addEventListener("click",event=>{
      event.stopPropagation();
      onOpenPlant(task.plantId);
    });
    return button;
  }

  function openTask(task,{updateRoute=true}={}){
    if(activeDetail){
      activeDetail.skipRouteClear=true;
      activeDetail.modal.close({immediate:true,restoreFocus:false});
      activeDetail=null;
    }
    if(updateRoute)syncTaskRoute(task.id);
    const detailId=`cell-balance-detail-${Math.random().toString(36).slice(2)}`;
    const detailRoot=text("div","cell-balance-detail");
    detailRoot.id=detailId;
    const scrollHost=text("div","cell-balance-detail-scroll-host");
    const viewport=text("div","cell-balance-detail-scroll");
    const body=text("div","cell-balance-detail-body");
    viewport.append(body);
    scrollHost.append(viewport);
    detailRoot.append(scrollHost);
    const detail={
      task,
      modal:null,
      root:detailRoot,
      body,
      scrollHost,
      viewport,
      feedback:null,
      innerFeedbacks:[],
      skeletons:null,
      data:null,
      failed:false,
      buttons:[],
      loadGeneration:0,
      skipRouteClear:false
    };
    detail.feedback=createScrollFeedback({
      host:scrollHost,
      viewport,
      content:body,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8,
      topFade:24
    });
    const modal=createModalDialog({
      glass,
      title:"Cell balance task",
      description:taskName(task),
      titleIcon:createDialogTitleIcon(
        createMaskedIcon(
          opaqueMaskURL("cell-balance.svg"),
          "plants-device-dialog-title-glyph"
        )
      ),
      className:"cell-balance-detail-dialog",
      content:detailRoot,
      onClose:()=>destroyDetail(detail)
    });
    detail.modal=modal;
    activeDetail=detail;
    renderDetailState(detail,{loading:true});
    void loadDetail(detail);
  }

  function destroyDetail(detail){
    if(!detail)return;
    if(!detail.skipRouteClear&&requestedTaskId===String(detail.task?.id||"")){
      syncTaskRoute("");
    }
    detail.skeletons?.destroy();
    detail.feedback?.destroy();
    for(const feedback of detail.innerFeedbacks)feedback.destroy();
    detail.innerFeedbacks=[];
    if(activeDetail===detail)activeDetail=null;
  }

  function detailLoadingNode(detail){
    detail.body.replaceChildren();
    const loading=text("div","cell-balance-detail-loading");
    const summary=text("div","cell-balance-detail-loading-summary");
    summary.dataset.skeleton="text";
    const panels=text("div","cell-balance-detail-loading-panels");
    const cellPanel=text("div","cell-balance-detail-loading-panel");
    cellPanel.dataset.skeleton="text";
    const taskPanel=text("div","cell-balance-detail-loading-panel");
    taskPanel.dataset.skeleton="text";
    panels.append(cellPanel,taskPanel);
    loading.append(summary,panels);
    detail.body.append(loading);
    detail.skeletons?.destroy();
    detail.skeletons=mountSkeletons({root:detail.body,delay:100});
  }

  function renderDetailState(detail,{loading=false,error=null}={}){
    detail.skeletons?.settle();
    detail.skeletons=null;
    detail.root.querySelector(":scope > .cell-balance-detail-actions")?.remove();
    if(loading){
      detailLoadingNode(detail);
      return;
    }
    if(error){
      detail.failed=true;
      detail.body.replaceChildren();
      const state=text("div","cell-balance-state cell-balance-detail-state");
      state.append(
        text("h2","cell-balance-state-title","Task details unavailable","Headline/Regular"),
        text("p","cell-balance-state-copy",`${error.message||"The task details could not be loaded."} Try again.`,"Footnote/Regular")
      );
      const retry=createStandardButton({label:"Retry"});
      detail.buttons.push(retry);
      detail.modal.registerSurface(retry,18);
      retry.addEventListener("click",()=>loadDetail(detail));
      state.append(retry);
      detail.body.append(state);
      return;
    }
    if(detail.data)renderDetail(detail,detail.data);
  }

  function createMetric(label,valueNode){
    const metric=text("div","cell-balance-detail-metric");
    metric.append(
      text("span","cell-balance-detail-label",label,"Caption1/Regular"),
      valueNode
    );
    return metric;
  }

  function createDetailAction(detail,label,targetStatus,{variant="neutral"}={}){
    const button=createStandardButton({
      label,
      variant,
      className:"cell-balance-detail-action"
    });
    detail.buttons.push(button);
    detail.modal.registerSurface(button,18);
    button.dataset.dialogTaskAction=targetStatus;
    button.disabled=pendingTaskIds.has(detail.task.id);
    button.addEventListener("click",()=>{
      if(targetStatus==="CANCEL"){
        openEndConfirmation(detail.task,button,{detail});
      }else{
        void runTaskAction(detail.task,targetStatus,{trigger:button,detail});
      }
    });
    return button;
  }

  function renderDetailActions(detail,data){
    const actions=text("div","wd-dialog-actions cell-balance-detail-actions");
    const active=ACTIVE_STATUSES.has(data.status);
    if(active&&state.access.canWrite){
      if(data.status==="PROCESSING"){
        actions.append(createDetailAction(detail,"Pause","PAUSE"));
      }else{
        actions.append(createDetailAction(detail,"Continue","RESTART"));
      }
      actions.append(createDetailAction(detail,"End task","CANCEL",{variant:"danger-solid"}));
    }else{
      const close=createStandardButton({label:"Close"});
      detail.buttons.push(close);
      detail.modal.registerSurface(close,18);
      close.addEventListener("click",()=>detail.modal.close());
      actions.append(close);
    }
    detail.root.append(actions);
  }

  function renderDetail(detail,data){
    for(const feedback of detail.innerFeedbacks)feedback.destroy();
    detail.innerFeedbacks=[];
    detail.root.querySelector(":scope > .cell-balance-detail-actions")?.remove();
    const previousCellScroll=detail.body.querySelector(".cell-balance-cell-scroll")?.scrollTop||0;
    const previousTaskScroll=detail.body.querySelector(".cell-balance-task-scroll")?.scrollTop||0;
    detail.body.replaceChildren();

    const top=text("div","cell-balance-detail-top");
    top.append(
      text("span","cell-balance-detail-kicker","Task status","Caption1/Regular"),
      createStatusPill(data.status)
    );
    const overview=text("div","cell-balance-detail-overview");
    overview.append(
      createMetric("Progress",text("span","cell-balance-detail-value",cycleText({
        completedCycles:data.completedCycles,
        successCount:data.successCount,
        failureCount:data.failureCount,
        targetCount:data.targetCount
      }),"Footnote/Medium")),
      createMetric("Created",createTaskTimeLabel(detail.task,data.createTime,{
        typeStyle:"Footnote/Regular",
        className:"cell-balance-detail-value"
      })),
      createMetric("Plant",createPlantButton(detail.task)),
      createMetric("Operator",text("span","cell-balance-detail-value",data.operator||"--","Footnote/Regular"))
    );
    detail.body.append(top,overview);

    const grid=text("div","cell-balance-detail-grid");
    grid.append(
      createCellPanel(detail,data),
      createSubtaskPanel(detail,data)
    );
    detail.body.append(grid);
    renderDetailActions(detail,data);

    requestAnimationFrame(()=>{
      const cellScroll=detail.body.querySelector(".cell-balance-cell-scroll");
      const taskScroll=detail.body.querySelector(".cell-balance-task-scroll");
      if(cellScroll)cellScroll.scrollTop=previousCellScroll;
      if(taskScroll)taskScroll.scrollTop=previousTaskScroll;
      for(const feedback of detail.innerFeedbacks)feedback.sync();
      detail.feedback?.sync();
    });
  }

  function createCellPanel(detail,data){
    const panel=text("section","cell-balance-panel wd-discussion-card");
    const totalCells=data.cellGroups.reduce(
      (sum,group)=>sum+group.cells.reduce((groupSum,cell)=>groupSum+cell.cellCount,0),
      0
    );
    const balancedCells=data.cellGroups.reduce(
      (sum,group)=>sum+group.cells.reduce(
        (groupSum,cell)=>groupSum+(Number.isFinite(cell.balancedCount)
          ?cell.balancedCount
          :cell.cells.filter(Boolean).length),
        0
      ),
      0
    );
    const head=text("header","cell-balance-panel-head");
    const legend=text("div","cell-balance-cell-legend");
    legend.append(
      text("span","cell-balance-legend-label","Balanced","Caption1/Regular"),
      text("span","cell-balance-legend-swatch is-balanced"),
      text("span","cell-balance-legend-label",`${balancedCells}/${totalCells}`,"Caption1/Regular")
    );
    head.append(
      text("h2","cell-balance-panel-title","Cell progress","Footnote/Emphasized"),
      legend
    );
    const panelBody=text("div","cell-balance-panel-body");
    const host=text("div","cell-balance-panel-scroll-host");
    const viewport=text("div","cell-balance-cell-scroll");
    const list=text("div","cell-balance-cell-list");
    const groups=data.cellGroups.filter(group=>group.cells.length);
    if(!groups.length){
      list.append(text("p","cell-balance-panel-empty","No cell data is available for this task.","Footnote/Regular"));
    }else{
      groups.forEach((group,index)=>{
        const groupNode=text("section","cell-balance-cell-group");
        const groupHead=text("div","cell-balance-cell-group-head");
        groupHead.append(
          text(
            "span",
            "cell-balance-cell-group-title",
            `BMS ${String(group.bcuIndex||index+1).padStart(2,"0")}`,
            "Caption1/Emphasized"
          ),
          text("span","cell-balance-cell-group-sn",group.bcuSn||"--","Caption1/Regular")
        );
        groupNode.append(groupHead);
        for(const cell of group.cells){
          const row=text("div","cell-balance-cell-row");
          const id=text("div","cell-balance-cell-id");
          id.append(
            text("span","cell-balance-cell-index",String(cell.bmuIndex??0).padStart(2,"0"),"Caption1/Emphasized"),
            text("span","cell-balance-cell-sn",cell.bmuSn||cell.productSn||"--","Caption1/Regular")
          );
          const rails=text("div","cell-balance-cell-rails");
          cell.cells.forEach((balanced,cellIndex)=>{
            const rail=text("span","cell-balance-cell-rail");
            rail.classList.toggle("is-balanced",balanced);
            rail.title=`Cell ${cellIndex+1}: ${balanced?"balanced":"pending"}`;
            rails.append(rail);
          });
          rails.setAttribute(
            "aria-label",
            `${cell.bmuSn||"Battery module"}: ${cell.balancedCount} of ${cell.cellCount} cells balanced`
          );
          row.append(id,rails);
          groupNode.append(row);
        }
        list.append(groupNode);
      });
    }
    viewport.append(list);
    host.append(viewport);
    panelBody.append(host);
    panel.append(head,panelBody);
    detail.innerFeedbacks.push(createScrollFeedback({
      host,
      viewport,
      content:list,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8,
      topFade:24
    }));
    return panel;
  }

  function createSubtaskPanel(detail,data){
    const panel=text("section","cell-balance-panel wd-discussion-card");
    const head=text("header","cell-balance-panel-head");
    head.append(
      text("h2","cell-balance-panel-title","Cycle history","Footnote/Emphasized"),
      text(
        "span",
        "cell-balance-panel-meta",
        `${data.subtasks.length} ${data.subtasks.length===1?"cycle":"cycles"}`,
        "Caption1/Regular"
      )
    );
    const panelBody=text("div","cell-balance-panel-body");
    const host=text("div","cell-balance-panel-scroll-host");
    const viewport=text("div","cell-balance-task-scroll");
    const list=text("div","cell-balance-subtask-list");
    if(!data.subtasks.length){
      list.append(text("p","cell-balance-panel-empty","No cycle history is available yet.","Footnote/Regular"));
    }else{
      data.subtasks.forEach((item,index)=>{
        const row=text("div","cell-balance-subtask-row");
        const identity=text("div","cell-balance-subtask-identity");
        identity.append(
          text("span","cell-balance-subtask-index",String(index+1).padStart(2,"0"),"Caption1/Emphasized"),
          createStatusPill(item.status,{compact:true})
        );
        const times=text("div","cell-balance-subtask-times");
        if(item.startTime){
          times.append(createTaskTimeLabel(detail.task,item.startTime,{
            typeStyle:"Caption1/Regular",
            className:"cell-balance-subtask-time"
          }));
        }else{
          times.append(text("span","cell-balance-subtask-time","--","Caption1/Regular"));
        }
        times.append(text("span","cell-balance-subtask-time-separator","–","Caption1/Regular"));
        if(item.endTime){
          times.append(createTaskTimeLabel(detail.task,item.endTime,{
            typeStyle:"Caption1/Regular",
            className:"cell-balance-subtask-time"
          }));
        }else{
          times.append(text("span","cell-balance-subtask-time is-live","In progress","Caption1/Regular"));
        }
        row.append(identity,times);
        list.append(row);
      });
    }
    viewport.append(list);
    host.append(viewport);
    panelBody.append(host);
    panel.append(head,panelBody);
    detail.innerFeedbacks.push(createScrollFeedback({
      host,
      viewport,
      content:list,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8,
      topFade:24
    }));
    return panel;
  }

  async function loadDetail(detail){
    const generation=++detail.loadGeneration;
    detail.failed=false;
    const hadData=Boolean(detail.data);
    if(!hadData)renderDetailState(detail,{loading:true});
    try{
      const data=await repository.getTask(detail.task.id);
      if(generation!==detail.loadGeneration)return;
      if(!data)throw new Error("This balance task is no longer available.");
      await hydrateTaskTimeZones([detail.task]);
      if(generation!==detail.loadGeneration)return;
      detail.data=data;
      detail.task={...detail.task,status:data.status,completedCycles:data.completedCycles,targetCount:data.targetCount};
      if(activeDetail===detail&&detail.modal?.dialog?.isConnected){
        renderDetailState(detail,{loading:false});
      }
    }catch(error){
      if(generation!==detail.loadGeneration)return;
      if(hadData){
        toast("Task details could not be refreshed.");
      }else{
        renderDetailState(detail,{error});
      }
    }
  }

  function openEndConfirmation(task,trigger,{detail=null}={}){
    createConfirmDialog({
      glass,
      title:"End this balance task?",
      description:`The active balancing cycles for ${taskName(task)} will stop. Completed cycle history is kept.`,
      confirmLabel:"End task",
      cancelLabel:"Cancel",
      icon:createMaskedIcon(
        opaqueMaskURL("cell-balance.svg"),
        "plants-device-action-icon"
      ),
      danger:true,
      onCancel:()=>trigger?.focus?.({preventScroll:true}),
      onConfirm:()=>void runTaskAction(task,"CANCEL",{trigger,detail})
    });
  }

  function setActionBusy(button,busy,busyLabel){
    if(!button)return;
    const label=button.querySelector(".wd-control-label");
    if(busy){
      if(label&&!button.dataset.originalLabel)button.dataset.originalLabel=label.textContent;
      if(label)label.textContent=busyLabel;
      button.disabled=true;
      button.setAttribute("aria-busy","true");
    }else{
      if(label&&button.dataset.originalLabel)label.textContent=button.dataset.originalLabel;
      button.disabled=false;
      button.removeAttribute("aria-busy");
    }
  }

  function disableTaskButtons(taskId,activeButton,action){
    const rows=element.querySelectorAll(`.cell-balance-task-row[data-task-id="${CSS.escape(taskId)}"]`);
    for(const row of rows){
      for(const button of row.querySelectorAll(".cell-balance-task-action")){
        if(button===activeButton)setActionBusy(button,true,`${action}…`);
        else button.disabled=true;
      }
    }
  }

  function enableTaskButtons(taskId){
    const rows=element.querySelectorAll(`.cell-balance-task-row[data-task-id="${CSS.escape(taskId)}"]`);
    for(const row of rows){
      for(const button of row.querySelectorAll(".cell-balance-task-action")){
        setActionBusy(button,false);
      }
    }
  }

  function runTaskAction(task,targetStatus,{trigger=null,detail=null}={}){
    const busyLabel=targetStatus==="PAUSE"
      ?"Pausing"
      :targetStatus==="RESTART"
        ?"Continuing"
        :"Ending";
    pendingTaskIds.add(task.id);
    disableTaskButtons(task.id,trigger,busyLabel);
    if(detail){
      for(const button of detail.buttons)button.disabled=true;
      setActionBusy(trigger,true,`${busyLabel}…`);
    }
    return enqueueOperation(async()=>{
      try{
        const updated=await repository.updateTaskStatus(task.id,targetStatus);
        if(!updated)throw new Error("The balance service rejected the status change.");
        clearNotice();
        toast(
          targetStatus==="PAUSE"
            ?"Balance task paused"
            :targetStatus==="RESTART"
              ?"Balance task continued"
              :"Balance task ended"
        );
        if(detail){
          detail.task={...detail.task,status:targetStatus==="RESTART"?"PROCESSING":targetStatus};
        }
        try{
          await Promise.all([
            refreshData({silent:true}),
            detail&&activeDetail===detail?loadDetail(detail):Promise.resolve()
          ]);
        }catch{
          showNotice("The task was updated, but the latest balance data could not be refreshed.");
          toast("Task updated; refresh failed");
        }
      }catch{
        enableTaskButtons(task.id);
        if(detail){
          for(const button of detail.buttons)button.disabled=false;
          setActionBusy(trigger,false);
        }
        showNotice("The balance task could not be updated. The current task state is unchanged; try the action again.");
        toast("Could not update balance task");
      }finally{
        pendingTaskIds.delete(task.id);
        enableTaskButtons(task.id);
        if(detail&&activeDetail===detail){
          for(const button of detail.buttons)button.disabled=false;
          setActionBusy(trigger,false);
        }
      }
    });
  }

  function bindTaskSurface(node,task){
    node.dataset.taskId=task.id;
    node.tabIndex=0;
    node.setAttribute(
      "aria-label",
      `${taskName(task)}, ${statusMeta(task.status).label}, ${cycleText(task)}, ${task.plantName}`
    );
    node.addEventListener("click",event=>{
      if(event.target.closest("button"))return;
      openTask(task);
    });
    node.addEventListener("keydown",event=>{
      if(event.target!==node||!["Enter"," "].includes(event.key))return;
      event.preventDefault();
      openTask(task);
    });
  }

  function createProgress(task){
    const target=Math.max(0,Number(task.targetCount)||0);
    const done=Math.max(0,Number(
      task.completedCycles
      ?? ((Number(task.successCount)||0)+(Number(task.failureCount)||0))
    )||0);
    const percent=target?Math.min(100,Math.round(done/target*100)):0;
    const progress=text("div","cell-balance-progress");
    progress.dataset.status=statusMeta(task.status).tone;
    const label=text("div","cell-balance-progress-label");
    label.append(
      text("span","cell-balance-cycle-value",cycleText(task),"Footnote/Regular")
    );
    const line=text("span","cell-balance-progress-line");
    const fill=text("span","cell-balance-progress-fill");
    fill.style.width=`${percent}%`;
    line.append(fill);
    progress.append(label,line);
    progress.setAttribute("role","progressbar");
    progress.setAttribute("aria-label",`${done} of ${target} cycles completed`);
    progress.setAttribute("aria-valuemin","0");
    progress.setAttribute("aria-valuemax",String(target));
    progress.setAttribute("aria-valuenow",String(Math.min(done,target)));
    return progress;
  }

  function createTaskActions(task){
    const actions=text("div","cell-balance-row-actions");
    if(!state.access.canWrite){
      actions.append(text("span","cell-balance-readonly","Read only","Footnote/Regular"));
      return actions;
    }
    if(task.status==="PROCESSING"){
      actions.append(createTaskButton(task,"Pause","PAUSE"));
    }else if(task.status==="PAUSE"){
      actions.append(createTaskButton(task,"Continue","RESTART"));
    }
    actions.append(createTaskButton(task,"End","CANCEL",{variant:"danger-solid"}));
    return actions;
  }

  function createTaskList(items,{ongoing}){
    const list=text("div","cell-balance-task-list");
    list.dataset.section=ongoing?"ongoing":"finished";
    list.setAttribute("role","list");
    list.setAttribute(
      "aria-label",
      `${ongoing?"Ongoing":"Finished"} battery cell balancing tasks`
    );
    for(const task of items)list.append(createTaskRow(task,{ongoing}));
    return list;
  }

  function createTaskCell(label,className=""){
    const cell=text("div",["cell-balance-task-cell",className].filter(Boolean).join(" "));
    cell.dataset.label=label;
    return cell;
  }

  function createTaskRow(task,{ongoing}){
    const row=text("div","cell-balance-task-row wd-hover-fill");
    bindTaskSurface(row,task);
    row.setAttribute("role","listitem");
    row.setAttribute("aria-haspopup","dialog");

    const snCell=createTaskCell("BMS SN","cell-balance-task-cell--bms");
    const sn=text(
      "span",
      "cell-balance-task-sn",
      task.bcuSn||task.productSn||task.bauSn||"--",
      "Footnote/Medium"
    );
    sn.title=task.bcuSn||task.productSn||task.bauSn||"--";
    snCell.append(sn);

    const plantCell=createTaskCell("Plant","cell-balance-task-cell--plant");
    plantCell.append(createPlantButton(task));

    const cyclesCell=createTaskCell("Cycles","cell-balance-task-cell--cycles");
    cyclesCell.append(createProgress(task));

    const statusCell=createTaskCell("Status","cell-balance-task-cell--status");
    statusCell.append(createStatusPill(task.status));

    const createdCell=createTaskCell("Created","cell-balance-task-cell--created");
    createdCell.append(createTaskTimeLabel(task,task.createTime,{
      typeStyle:"Footnote/Regular",
      className:"cell-balance-time"
    }));

    const finalCell=createTaskCell(ongoing?"Actions":"Ended","cell-balance-task-cell--final");
    if(ongoing){
      finalCell.append(createTaskActions(task));
    }else{
      finalCell.append(task.endTime
        ?createTaskTimeLabel(task,task.endTime,{
          typeStyle:"Footnote/Regular",
          className:"cell-balance-time"
        })
        :text("span","cell-balance-time","--","Footnote/Regular"));
    }
    row.append(snCell,plantCell,cyclesCell,statusCell,createdCell,finalCell);
    return row;
  }

  function createCollapsibleSection(key,title,count,content){
    const section=text("section",`cell-balance-section cell-balance-section--${key}`);
    section.setAttribute("aria-label",title);
    const contentId=`cell-balance-${key}-content-${Math.random().toString(36).slice(2)}`;
    const heading=text("button","cell-balance-group-header wd-control-state");
    heading.type="button";
    heading.setAttribute("aria-controls",contentId);
    heading.setAttribute("aria-expanded",String(sectionExpanded[key]));
    const disclosure=createIcon("disclosure");
    disclosure.classList.add("cell-balance-disclosure-icon","wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span","cell-balance-group-title",title,"Footnote/Emphasized"),
      text(
        "span",
        "cell-balance-group-count",
        String(count),
        "Footnote/Regular"
      )
    );
    content.classList.add("cell-balance-group-content");
    content.id=contentId;
    content.hidden=!sectionExpanded[key];
    content.inert=!sectionExpanded[key];
    disclosureDisposers.push(bindDisclosure(heading,content));
    heading.addEventListener("click",()=>{
      sectionExpanded[key]=heading.getAttribute("aria-expanded")==="true";
    });
    section.append(heading,content);
    return section;
  }

  function createGroupLoading(){
    const skeleton=text("div","cell-balance-table-skeleton");
    skeleton.dataset.skeleton="table";
    skeleton.setAttribute("aria-label","Loading balance tasks");
    return skeleton;
  }

  function createGroupError(key,error){
    const stateNode=text("div","cell-balance-group-error");
    stateNode.setAttribute("role","alert");
    stateNode.append(
      text(
        "span",
        "cell-balance-group-error-copy",
        error?.message||"This task group could not be loaded.",
        "Footnote/Regular"
      )
    );
    const retry=addPageButton(createStandardButton({
      label:"Retry",
      className:"cell-balance-group-retry"
    }));
    retry.addEventListener("click",()=>void loadGroup(key,{preserve:false}));
    stateNode.append(retry);
    return stateNode;
  }

  function createOngoingEmpty(){
    const empty=text("div","cell-balance-ongoing-empty");
    const mark=text("span","cell-balance-empty-mark");
    mark.append(createMaskedIcon(
      opaqueMaskURL("cell-balance.svg"),
      "cell-balance-empty-glyph"
    ));
    const copy=text("div","cell-balance-empty-copy");
    copy.append(
      text("h3","cell-balance-empty-title","No active balancing jobs","Footnote/Emphasized"),
      text(
        "p",
        "cell-balance-empty-body",
        "Running or paused cell balance tasks will appear here.",
        "Footnote/Regular"
      )
    );
    empty.append(mark,copy);
    return empty;
  }

  function createGroupContent(key){
    const items=state[key];
    const group=state.groups[key];
    const frag=text("div","cell-balance-group-stack");
    if(group.loading&&!items.length){
      frag.append(createGroupLoading());
      return frag;
    }
    if(group.error){
      frag.append(createGroupError(key,group.error));
    }
    if(items.length){
      frag.append(createTaskList(items,{ongoing:key==="ongoing"}));
    }else if(!group.loading&&!group.error){
      if(key==="ongoing"){
        frag.append(createOngoingEmpty());
      }else{
        const empty=text("div","cell-balance-finished-empty");
        empty.append(text(
          "p",
          "cell-balance-empty-body",
          "Completed and ended cell balance tasks will appear here.",
          "Footnote/Regular"
        ));
        frag.append(empty);
      }
    }
    return frag;
  }

  function createOngoingSection(){
    return createCollapsibleSection(
      "ongoing",
      "Ongoing",
      state.groups.ongoing.loading?"…":state.ongoing.length,
      createGroupContent("ongoing")
    );
  }

  function createFinishedSection(){
    return createCollapsibleSection(
      "finished",
      "Finished",
      state.groups.finished.loading?"…":state.finished.length,
      createGroupContent("finished")
    );
  }

  function syncRequestedDetail(){
    if(!requestedTaskId||!loaded||!state.access.canRead)return;
    if(activeDetail&&String(activeDetail.task?.id||"")===requestedTaskId)return;
    const task=[...state.ongoing,...state.finished].find(
      item=>String(item.id)===requestedTaskId
    );
    if(task){
      openTask(task,{updateRoute:false});
      return;
    }
    if(!state.groups.ongoing.loading&&!state.groups.finished.loading){
      openTask({id:requestedTaskId}, {updateRoute:false});
    }
  }

  function renderData(){
    clearPageButtons();
    clearDisclosures();
    if(!state.access.canView){
      renderState({
        title:"Access restricted",
        description:"Your account does not have permission to open the Cell balance workspace."
      });
      return;
    }
    if(!state.access.canRead){
      renderState({
        title:"Access restricted",
        description:"Your account can open this page but does not have permission to read battery cell balance tasks."
      });
      return;
    }
    content.replaceChildren(createOngoingSection());
    const finished=state.groups.finished;
    if(state.finished.length||finished.loading||finished.error){
      content.append(createFinishedSection());
    }
    syncRequestedDetail();
    requestAnimationFrame(()=>{
      if(pendingScrollTop){
        viewport.scrollTop=pendingScrollTop;
        pendingScrollTop=0;
      }
      pageScroll.sync();
    });
  }

  async function loadGroup(key,{preserve=true}={}){
    const generation=++groupGenerations[key];
    const group=state.groups[key];
    group.loading=true;
    group.error=null;
    renderData();
    try{
      const page=await repository.listTasks({ongoing:key==="ongoing"});
      if(destroyed||generation!==groupGenerations[key])return;
      const items=[...(page?.items||[])];
      state[key]=items;
      group.loading=false;
      renderData();
      await hydrateTaskTimeZones(items);
      if(destroyed||generation!==groupGenerations[key])return;
      return page;
    }catch(error){
      if(destroyed||generation!==groupGenerations[key])return;
      group.error=error;
      if(!preserve)state[key]=[];
      throw error;
    }finally{
      if(!destroyed&&generation===groupGenerations[key]){
        group.loading=false;
        renderData();
      }
    }
  }

  async function loadInitial(){
    if(loading||destroyed)return;
    loading=true;
    state.error=null;
    renderLoading();
    try{
      let access;
      try{
        access=await repository.getAccess();
      }catch(error){
        state.access={canView:false,canRead:false,canWrite:false};
        state.error=error;
        loaded=false;
        lastLoadedAt=0;
        renderState({
          title:"Access check unavailable",
          description:"Your permissions could not be verified. Check the connection and try again.",
          retry:()=>loadInitial()
        });
        return;
      }
      state.access=access;
      onAccessChange(access);
      if(!access.canView||!access.canRead){
        loaded=true;
        lastLoadedAt=Date.now();
        renderData();
        return;
      }
      state.groups.ongoing.error=null;
      state.groups.finished.error=null;
      const results=await Promise.allSettled([
        loadGroup("ongoing",{preserve:false}),
        loadGroup("finished",{preserve:false})
      ]);
      if(results.every(result=>result.status==="rejected")&&!destroyed){
        state.error=results[0].reason;
      }
      loaded=true;
      lastLoadedAt=Date.now();
      renderData();
    }catch(error){
      state.error=error;
      renderError(error);
    }finally{
      loading=false;
      skeletonSession?.settle();
      skeletonSession=null;
    }
  }

  async function refreshData({silent=true}={}){
    if(!loaded||destroyed)return;
    loading=true;
    try{
      const results=await Promise.allSettled([
        loadGroup("ongoing",{preserve:true}),
        loadGroup("finished",{preserve:true})
      ]);
      const failed=results.find(result=>result.status==="rejected");
      if(failed)throw failed.reason;
      lastLoadedAt=Date.now();
    }catch(error){
      state.error=error;
      if(silent&&loaded){
        showNotice("One or more task groups could not be refreshed. Previously loaded tasks are still shown.");
        toast("Could not refresh balance tasks");
      }else{
        renderError(error);
      }
      throw error;
    }finally{
      loading=false;
    }
  }

  function show(params={}){
    const previousTaskId=routeParams.taskId;
    routeParams={...params};
    requestedTaskId=String(params?.taskId||"");
    if(previousTaskId&&!requestedTaskId&&activeDetail){
      activeDetail.skipRouteClear=true;
      activeDetail.modal.close({immediate:true,restoreFocus:false});
      activeDetail=null;
    }
    visible=true;
    if(!loaded){
      void loadInitial();
      return;
    }
    if(Date.now()-lastLoadedAt>15_000){
      void enqueueOperation(()=>refreshData({silent:true})).catch(()=>{});
    }
    syncRequestedDetail();
    requestAnimationFrame(()=>pageScroll.sync());
  }

  function hide(){
    visible=false;
    if(activeDetail){
      activeDetail.skipRouteClear=true;
      activeDetail.modal.close({immediate:true,restoreFocus:false});
      activeDetail=null;
    }
  }

  function snapshot(){
    return {scrollTop:viewport.scrollTop};
  }

  function restore(value={}){
    pendingScrollTop=Number(value?.scrollTop)||0;
    requestAnimationFrame(()=>{
      if(!content.querySelector(".cell-balance-state"))viewport.scrollTop=pendingScrollTop;
      pageScroll.sync();
    });
  }

  function destroy(){
    destroyed=true;
    hide();
    skeletonSession?.destroy();
    clearDisclosures();
    pageScroll.destroy();
    clearPageButtons();
    element.remove();
  }

  return {
    element,
    show,
    hide,
    snapshot,
    restore,
    destroy,
    isVisible:()=>visible,
    refresh:()=>loaded?enqueueOperation(()=>refreshData({silent:true})):Promise.resolve()
  };
}
