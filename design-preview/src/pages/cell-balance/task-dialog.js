import {createTextElement as text} from "../../foundations/dom.js";
import {createStandardButton,setControlLabel} from "../../components/controls.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {createIcon,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createSegmentedControl} from "../../components/segmented-control.js";
import {mountSkeletons} from "../../components/skeleton.js";
import {createTimeLabel} from "../../components/time-label.js";
import {apiUserMessage} from "../../services/api-errors.js";
import {timeZoneForPlant} from "../plants/plant-timezone.js";
import {createSerialQueue} from "../../foundations/serial-queue.js";

function clampCycles(value){
  const parsed=Math.floor(Number(value));
  return Number.isFinite(parsed)&&parsed>0?parsed:1;
}

function cloneClusters(rows){
  return rows.map(cluster=>({
    ...cluster,
    cells:cluster.cells.map(cell=>({
      ...cell,
      balanceData:[...cell.balanceData]
    }))
  }));
}

export function buildCellBalanceTaskPayload(clusters=[],targetCount=1){
  const resolvedTarget=String(clampCycles(targetCount));
  return clusters
    .map(cluster=>{
      const nestedBalanceList=(cluster?.cells||[])
        .map(cell=>cell.balanceData.map(value=>value?1:0));
      if(nestedBalanceList.every(row=>row.every(value=>value===0)))return null;
      return {
        bcuSn:cluster.bcuSn,
        nestedBalanceList,
        targetCount:resolvedTarget
      };
    })
    .filter(Boolean);
}

export function openCellBalanceTaskDialog({
  glass,
  repository,
  device,
  plant,
  access={canRead:true,canWrite:true},
  toast=()=>{},
  onCreated=null,
  onTasksChanged=null
}){
  const root=text("div","cell-balance-create-content wd-balance-dialog-content");
  const tabSwitch=createSegmentedControl({
    items:[
      {id:"balance",label:"Create plan"},
      {id:"tasks",label:"Task history",disabled:access.canRead===false}
    ],
    value:"balance",
    label:"Cell balance views",
    className:"cell-balance-create-tabs wd-segmented-control--dialog-tabs",
    glass,
    radius:18,
    onChange:setTab
  });
  const tabList=tabSwitch.element;
  for(const option of tabList.querySelectorAll(".wd-segmented-control-option")){
    const value=option.dataset.value;
    option.id=`cell-balance-create-tab-${value}`;
    option.setAttribute("aria-controls",`cell-balance-create-panel-${value}`);
    if(value==="tasks"){
      option.addEventListener("click",()=>{
        if(
          activeTab==="tasks"&&
          (taskState.detailLoading||taskState.detail||taskState.detailError)
        )backToDeviceTaskList();
      });
    }
  }

  const balanceView=text("section","cell-balance-create-view");
  balanceView.id="cell-balance-create-panel-balance";
  balanceView.setAttribute("role","tabpanel");
  balanceView.setAttribute("aria-labelledby","cell-balance-create-tab-balance");
  const tasksView=text("section","cell-balance-create-view cell-balance-create-view--tasks");
  tasksView.id="cell-balance-create-panel-tasks";
  tasksView.setAttribute("role","tabpanel");
  tasksView.setAttribute("aria-labelledby","cell-balance-create-tab-tasks");
  tasksView.hidden=true;

  const toolbar=text("div","cell-balance-create-toolbar");
  const cyclesField=text("label","plants-device-field cell-balance-create-cycles-field");
  const cyclesLabel=text(
    "span",
    "plants-device-field-label",
    "Balance cycles",
    "Caption1/Emphasized"
  );
  const cyclesControl=text(
    "span",
    "plants-device-field-control cell-balance-create-cycles-control wd-edit-field wd-edit-field--adaptive"
  );
  const cyclesInput=text("input","cell-balance-create-cycles-input");
  cyclesInput.type="number";
  cyclesInput.min="1";
  cyclesInput.max="999";
  cyclesInput.step="1";
  cyclesInput.inputMode="numeric";
  cyclesInput.value="1";
  cyclesInput.setAttribute("aria-label","Balance cycles");
  cyclesControl.append(
    cyclesInput,
    text("span","plants-device-field-unit cell-balance-create-cycles-unit","cycles","Footnote/Regular")
  );
  cyclesField.append(
    cyclesLabel,
    cyclesControl
  );
  toolbar.append(cyclesField);

  const error=text("p","cell-balance-create-error");
  error.hidden=true;
  error.setAttribute("role","alert");

  const card=text("section","cell-balance-create-card wd-discussion-card");
  const cardHead=text("header","cell-balance-create-card-head");
  const cardTitle=text("h3","cell-balance-create-card-title","Cell selection","Footnote/Emphasized");
  const summary=text("span","cell-balance-create-summary","Loading…","Footnote/Regular");
  cardHead.append(cardTitle,summary);
  const tabsHost=text("div","cell-balance-create-cluster-tabs");
  tabsHost.setAttribute("role","group");
  tabsHost.setAttribute("aria-label","Battery clusters");
  tabsHost.hidden=true;
  tabsHost.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    const tabs=[...tabsHost.querySelectorAll(".cell-balance-create-cluster-tab")];
    if(!tabs.length)return;
    event.preventDefault();
    const current=tabs.indexOf(document.activeElement);
    const next=event.key==="Home"
      ?0
      :event.key==="End"
        ?tabs.length-1
        :(Math.max(0,current)+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
    tabs[next].click();
    tabs[next].focus({preventScroll:true});
  });
  const cardBody=text("div","cell-balance-create-card-body");
  card.append(cardHead,tabsHost,cardBody);

  const actions=text("footer","wd-dialog-actions cell-balance-create-actions");
  const cancel=createStandardButton({label:"Cancel"});
  const create=createStandardButton({
    label:"Start balancing",
    variant:"primary",
    className:"cell-balance-create-submit"
  });
  actions.append(cancel,...(access.canWrite?[create]:[]));
  balanceView.append(toolbar,error,card,actions);
  root.append(tabList,balanceView,tasksView);

  let clusters=[];
  let activeClusterIndex=0;
  let feedback=null;
  let skeletonSession=null;
  let loading=false;
  let submitting=false;
  let destroyed=false;
  let activeTab="balance";
  let hasUnsavedSelection=false;
  let discardConfirmationOpen=false;
  let allowClose=false;
  let loadGeneration=0;
  let viewport=null;
  let clusterContent=null;
  let taskSkeletonSession=null;
  let taskFeedback=null;
  const taskDetailFeedbacks=[];
  const taskTimeZone=timeZoneForPlant(plant);
  const taskState={
    loaded:false,
    loading:false,
    error:null,
    items:[],
    detail:null,
    detailLoading:false,
    detailError:null
  };
  let taskGeneration=0;
  let taskDetailGeneration=0;
  const taskQueue=createSerialQueue();
  const pendingDeviceTaskIds=new Set();

  const modal=createModalDialog({
    glass,
    title:"Cell balance",
    titleIcon:createDialogTitleIcon(
      createMaskedIcon(
        opaqueMaskURL("cell-balance.svg"),
        "plants-device-dialog-title-glyph"
      )
    ),
    className:"cell-balance-create-dialog wd-balance-dialog",
    animateHeight:false,
    content:root,
    onBeforeClose:()=>{
      if(submitting)return false;
      if(allowClose||destroyed||!hasUnsavedSelection){
        return true;
      }
      if(discardConfirmationOpen)return false;
      discardConfirmationOpen=true;
      createConfirmDialog({
        glass,
        title:"Discard unsaved cell selection?",
        description:"The cells selected for this balance task have not been started. Discard them and close this dialog?",
        confirmLabel:"Discard",
        cancelLabel:"Stay",
        danger:true,
        onCancel:()=>{
          discardConfirmationOpen=false;
        },
        onConfirm:()=>{
          discardConfirmationOpen=false;
          allowClose=true;
          modal.close();
        },
        onClose:()=>{
          discardConfirmationOpen=false;
        }
      });
      return false;
    },
    onClose:()=>{
      destroyed=true;
      taskGeneration+=1;
      taskDetailGeneration+=1;
      skeletonSession?.destroy();
      taskSkeletonSession?.destroy();
      taskFeedback?.destroy();
      for(const item of taskDetailFeedbacks)item.destroy();
      tabSwitch.destroy();
      feedback?.destroy();
    }
  });
  modal.registerSurface(cancel,18);
  if(access.canWrite)modal.registerSurface(create,18);

  function enqueueTaskOperation(operation){
    return taskQueue.enqueue(operation);
  }

  function taskActive(task){
    return task?.status==="PROCESSING"||task?.status==="PAUSE";
  }

  function taskStatusLabel(status){
    return status==="PROCESSING"
      ?"Processing"
      :status==="PAUSE"
        ?"Paused"
        :status==="COMPLETED"
          ?"Completed"
          :status==="CANCEL"
            ?"Ended"
            :status||"Unknown";
  }

  function taskCycleText(task){
    const done=Number(task?.completedCycles??((Number(task?.successCount)||0)+(Number(task?.failureCount)||0)))||0;
    const target=Number(task?.targetCount)||0;
    return `${done}/${target} cycles`;
  }

  function createTaskStatus(task,{typeStyle="Caption1/Emphasized"}={}){
    const pill=text("span","cell-balance-device-task-status");
    pill.dataset.status=String(task?.status||"").toLowerCase();
    pill.append(
      text("span","cell-balance-device-task-status-dot"),
      text("span","",taskStatusLabel(task?.status),typeStyle)
    );
    pill.setAttribute("aria-label",`Status: ${taskStatusLabel(task?.status)}`);
    return pill;
  }

  function createTaskTime(value,className="cell-balance-device-task-time"){
    return value
      ?createTimeLabel(value,{typeStyle:"Caption1/Regular",className,timeZone:taskTimeZone})
      :text("span",className,"--","Caption1/Regular");
  }

  function createTaskTimeRange(task,{className="cell-balance-device-task-range"}={}){
    const range=text("div",className);
    range.append(
      createTaskTime(task.createTime),
      text("span","cell-balance-device-task-range-separator","–","Caption1/Regular"),
      task.endTime
        ?createTaskTime(task.endTime)
        :text("span","cell-balance-device-task-time","In progress","Caption1/Regular")
    );
    return range;
  }

  function setTab(next){
    const tasks=next==="tasks";
    activeTab=tasks?"tasks":"balance";
    if(tasks)clearDeviceTaskDetail();
    balanceView.hidden=tasks;
    tasksView.hidden=!tasks;
    if(tasks&&!taskState.loaded&&!taskState.loading){
      void loadDeviceTasks();
    }else if(tasks){
      requestAnimationFrame(()=>taskFeedback?.sync());
    }
  }

  function createTaskAction(task,label,status,{danger=false}={}){
    const button=createStandardButton({
      label,
      variant:danger?"danger-solid":"neutral",
      className:"cell-balance-device-task-action"
    });
    modal.registerSurface(button,18);
    button.dataset.taskAction=status;
    button.disabled=pendingDeviceTaskIds.has(task.id);
    button.addEventListener("click",event=>{
      event.stopPropagation();
      if(status==="CANCEL"){
        createConfirmDialog({
          glass,
          title:"End this balance task?",
          description:`The active balancing cycles for ${task.bcuSn||"this battery"} will stop. Completed cycle history is kept.`,
          confirmLabel:"End task",
          cancelLabel:"Cancel",
          icon:createMaskedIcon(
            opaqueMaskURL("cell-balance.svg"),
            "plants-device-action-icon"
          ),
          danger:true,
          onCancel:()=>button.focus({preventScroll:true}),
          onConfirm:()=>void runDeviceTaskAction(task,status)
        });
      }else{
        void runDeviceTaskAction(task,status);
      }
    });
    return button;
  }

  function taskActions(task){
    const actions=text("div","cell-balance-device-task-actions");
    if(!access.canWrite){
      actions.append(text("span","cell-balance-device-task-readonly","Read only","Caption1/Regular"));
      return actions;
    }
    if(task.status==="PROCESSING")actions.append(createTaskAction(task,"Pause","PAUSE"));
    if(task.status==="PAUSE")actions.append(createTaskAction(task,"Continue","RESTART"));
    if(taskActive(task))actions.append(createTaskAction(task,"End","CANCEL",{danger:true}));
    return actions;
  }

  function openDeviceTask(task){
    taskState.detail=null;
    taskState.detailError=null;
    taskState.detailLoading=true;
    renderDeviceTasks();
    void loadDeviceTaskDetail(task);
  }

  function clearDeviceTaskDetail(){
    taskDetailGeneration+=1;
    taskState.detail=null;
    taskState.detailTask=null;
    taskState.detailLoading=false;
    taskState.detailError=null;
  }

  function backToDeviceTaskList(){
    clearDeviceTaskDetail();
    renderDeviceTasks();
  }

  function bindDeviceTaskRow(row,task){
    row.tabIndex=0;
    row.setAttribute("role","listitem");
    row.setAttribute("aria-label",`${task.bcuSn||"Balance task"}, ${taskCycleText(task)}, ${taskStatusLabel(task.status)}`);
    row.addEventListener("click",event=>{
      if(event.target.closest("button"))return;
      openDeviceTask(task);
    });
    row.addEventListener("keydown",event=>{
      if(event.target!==row||!["Enter"," "].includes(event.key))return;
      event.preventDefault();
      openDeviceTask(task);
    });
  }

  function createDeviceTaskRow(task){
    const row=text("div","cell-balance-device-task-row wd-hover-fill");
    row.classList.toggle("is-active",taskActive(task));
    row.dataset.taskId=task.id;
    bindDeviceTaskRow(row,task);
    const target=Math.max(0,Number(task.targetCount)||0);
    const done=Math.max(0,Number(task.completedCycles)||0);
    const percent=target?Math.min(100,Math.round(done/target*100)):0;
    const cycles=text("div","cell-balance-device-task-cycle");
    cycles.append(text("span","cell-balance-device-task-cycle-value",taskCycleText(task),"Footnote/Regular"));
    const line=text("span","cell-balance-device-task-cycle-line");
    const fill=text("span","cell-balance-device-task-cycle-fill");
    fill.style.width=`${percent}%`;
    line.append(fill);
    cycles.append(line);

    const status=text("div","cell-balance-device-task-status-cell");
    status.append(createTaskStatus(task));

    const range=createTaskTimeRange(task);
    row.append(cycles,status,range);
    if(taskActive(task)){
      const final=text("div","cell-balance-device-task-final");
      final.append(taskActions(task));
      row.append(final);
    }
    return row;
  }

  function createDeviceTaskGroup(title,items){
    const group=text("section","cell-balance-device-task-group");
    const contentId=`cell-balance-device-${title.toLowerCase()}-${Math.random().toString(36).slice(2)}`;
    const head=text("button","cell-balance-device-task-group-head wd-control-state");
    head.type="button";
    head.setAttribute("aria-controls",contentId);
    head.setAttribute("aria-expanded","true");
    const disclosure=createIcon("disclosure");
    disclosure.classList.add("cell-balance-device-task-disclosure","wd-disclosure-icon");
    head.append(
      disclosure,
      text("h4","cell-balance-device-task-group-title",title,"Footnote/Emphasized"),
      text("span","cell-balance-device-task-group-count",String(items.length),"Caption1/Regular")
    );
    const list=text("div","cell-balance-device-task-list");
    list.id=contentId;
    list.setAttribute("role","list");
    for(const task of items)list.append(createDeviceTaskRow(task));
    list.classList.add("cell-balance-device-task-group-content");
    bindDisclosure(head,list);
    group.append(head,list);
    return group;
  }

  function createDeviceTaskState(title,copy,{retry=null}={}){
    const state=text("div","cell-balance-device-task-state");
    state.append(
      text("h4","cell-balance-device-task-state-title",title,"Headline/Regular"),
      text("p","cell-balance-device-task-state-copy",copy,"Footnote/Regular")
    );
    if(retry){
      const button=createStandardButton({label:"Retry",className:"cell-balance-device-task-retry"});
      modal.registerSurface(button,18);
      button.addEventListener("click",retry);
      state.append(button);
    }
    return state;
  }

  function renderDeviceTasks(){
    taskSkeletonSession?.settle();
    taskSkeletonSession=null;
    taskFeedback?.destroy();
    taskFeedback=null;
    for(const item of taskDetailFeedbacks.splice(0))item.destroy();
    if(!tasksView||tasksView.hidden)return;
    if(access.canRead===false){
      tasksView.replaceChildren(createDeviceTaskState(
        "Access restricted",
        "Your account does not have permission to read tasks for this battery."
      ),createDeviceTaskFooter());
      return;
    }
    if(taskState.detailLoading||taskState.detail||taskState.detailError){
      tasksView.replaceChildren(
        createDeviceTaskDetailView(),
        createDeviceTaskFooter({detail:true})
      );
      return;
    }
    if(taskState.loading&&!taskState.items.length){
      const loading=text("div","cell-balance-device-task-loading");
      const head=text("div","cell-balance-device-task-loading-head");
      head.dataset.skeleton="text";
      const body=text("div","cell-balance-device-task-loading-body");
      body.dataset.skeleton="table";
      loading.append(head,body);
      tasksView.replaceChildren(loading,createDeviceTaskFooter());
      taskSkeletonSession=mountSkeletons({root:tasksView,delay:100});
      return;
    }
    if(taskState.error&&!taskState.items.length){
      tasksView.replaceChildren(createDeviceTaskState(
        "Tasks unavailable",
        apiUserMessage(taskState.error),
        {retry:()=>void loadDeviceTasks()}
      ),createDeviceTaskFooter());
      return;
    }
    if(!taskState.items.length){
      tasksView.replaceChildren(createDeviceTaskState(
        "No balance tasks",
        "Tasks created for this battery will appear here."
      ),createDeviceTaskFooter());
      return;
    }
    const scrollHost=text("div","cell-balance-device-task-scroll-host");
    const shell=text("div","cell-balance-device-task-shell");
    if(taskState.error){
      shell.append(createDeviceTaskState(
        "Tasks could not be refreshed",
        "The previously loaded tasks are still shown.",
        {retry:()=>void loadDeviceTasks({preserve:true})}
      ));
    }
    const active=taskState.items.filter(taskActive);
    const finished=taskState.items.filter(task=>!taskActive(task));
    shell.append(createDeviceTaskGroup("Ongoing",active));
    if(finished.length)shell.append(createDeviceTaskGroup("Finished",finished));
    scrollHost.append(shell);
    tasksView.replaceChildren(scrollHost,createDeviceTaskFooter());
    taskFeedback=createScrollFeedback({
      host:scrollHost,
      viewport:shell,
      content:shell,
      visibility:"hover",
      preserveBottomOnShrink:true,
      topInset:8,
      bottomInset:8,
      topFade:24,
      railGutter:0
    });
    requestAnimationFrame(()=>taskFeedback?.sync());
  }

  function createDeviceTaskDetailView(){
    const shell=text("div","cell-balance-device-task-detail-view");
    if(taskState.detailLoading){
      const loading=text("div","cell-balance-device-task-detail-loading");
      loading.dataset.skeleton="text";
      shell.append(loading);
      return shell;
    }
    if(taskState.detailError){
      shell.append(createDeviceTaskState(
        "Task details unavailable",
        apiUserMessage(taskState.detailError),
        {retry:()=>void loadDeviceTaskDetail(taskState.detailTask,{preserve:true})}
      ));
      return shell;
    }
    const detail=taskState.detail;
    const task=taskState.detailTask;
    const top=text("div","cell-balance-device-task-detail-top");
    const summary=text("div","cell-balance-device-task-detail-summary");
    for(const [label,value] of [
      ["Progress",taskCycleText({...task,...detail})],
      ["Created",null],
      ["Operator",detail.operator||"--"]
    ]){
      const metric=text("div","cell-balance-device-task-detail-metric");
      metric.append(text("span","cell-balance-device-task-detail-label",label,"Caption1/Regular"));
      metric.append(
        label==="Created"
          ?createTaskTime(detail.createTime,"cell-balance-device-task-detail-value")
          :text("span","cell-balance-device-task-detail-value",value,"Footnote/Medium")
      );
      summary.append(metric);
    }
    top.append(summary,taskActions(task));
    shell.append(top);

    const grid=text("div","cell-balance-device-task-detail-grid");
    const cellsPanel=text("section","cell-balance-device-task-panel wd-discussion-card");
    const cellsHead=text("header","cell-balance-device-task-panel-head");
    cellsHead.append(text("h4","cell-balance-device-task-panel-title","Cell progress","Footnote/Emphasized"));
    const cellList=text("div","cell-balance-device-task-cell-list");
    const groups=detail.cellGroups.filter(group=>group.cells.length);
    if(!groups.length){
      cellList.append(text("p","cell-balance-device-task-empty","No cell data is available.","Footnote/Regular"));
    }else{
      for(const group of groups){
        const groupHead=text("div","cell-balance-device-task-cell-group");
        groupHead.append(
          text("strong","cell-balance-device-task-cell-group-title",group.bcuSn||"--","Caption1/Emphasized")
        );
        cellList.append(groupHead);
        for(const cell of group.cells){
          const row=text("div","cell-balance-device-task-cell-row");
          row.append(text(
            "span",
            "cell-balance-device-task-cell-id",
            `${String(cell.bmuIndex||0).padStart(2,"0")} ${cell.bmuSn||cell.productSn||"--"}`,
            "Caption1/Regular"
          ));
          const rails=text("div","cell-balance-device-task-rails");
          cell.cells.forEach((balanced,index)=>{
            const rail=text("span","cell-balance-device-task-rail");
            rail.classList.toggle("is-balanced",balanced);
            rail.title=`Cell ${index+1}: ${balanced?"balanced":"pending"}`;
            rails.append(rail);
          });
          row.append(rails);
          cellList.append(row);
        }
      }
    }
    const cellScrollHost=text("div","cell-balance-device-task-panel-scroll");
    const cellScroll=text("div","cell-balance-device-task-scroll");
    cellScroll.append(cellList);
    cellScrollHost.append(cellScroll);
    cellsPanel.append(cellsHead,cellScrollHost);
    taskDetailFeedbacks.push(createScrollFeedback({
      host:cellScrollHost,
      viewport:cellScroll,
      content:cellList,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8,
      topFade:24
    }));

    const historyPanel=text("section","cell-balance-device-task-panel wd-discussion-card");
    const historyHead=text("header","cell-balance-device-task-panel-head");
    historyHead.append(text("h4","cell-balance-device-task-panel-title","Cycle history","Footnote/Emphasized"));
    const history=text("div","cell-balance-device-task-history");
    if(!detail.subtasks.length){
      history.append(text("p","cell-balance-device-task-empty","No cycle history is available yet.","Footnote/Regular"));
    }else{
      detail.subtasks.forEach((item,index)=>{
        const row=text("div","cell-balance-device-task-history-row");
        const identity=text("div","cell-balance-device-task-history-identity");
        identity.append(
          text("span","cell-balance-device-task-history-index",String(index+1).padStart(2,"0"),"Caption1/Emphasized"),
          createTaskStatus({status:item.status},{typeStyle:"Caption2/Emphasized"})
        );
        const range=text("div","cell-balance-device-task-history-range");
        range.append(
          createTaskTime(item.startTime),
          text("span","cell-balance-device-task-history-separator","–","Caption1/Regular"),
          item.endTime
            ?createTaskTime(item.endTime)
            :text("span","cell-balance-device-task-time","In progress","Caption1/Regular")
        );
        row.append(identity,range);
        history.append(row);
      });
    }
    const historyScrollHost=text("div","cell-balance-device-task-panel-scroll");
    const historyScroll=text("div","cell-balance-device-task-scroll");
    historyScroll.append(history);
    historyScrollHost.append(historyScroll);
    historyPanel.append(historyHead,historyScrollHost);
    taskDetailFeedbacks.push(createScrollFeedback({
      host:historyScrollHost,
      viewport:historyScroll,
      content:history,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8,
      topFade:24
    }));
    grid.append(cellsPanel,historyPanel);
    shell.append(grid);
    return shell;
  }

  function createDeviceTaskFooter({detail=false}={}){
    const footer=text(
      "footer",
      "wd-dialog-actions cell-balance-create-actions cell-balance-device-task-footer"
    );
    const button=createStandardButton({label:detail?"Back to tasks":"Close"});
    modal.registerSurface(button,18);
    button.addEventListener("click",()=>{
      if(detail)backToDeviceTaskList();
      else modal.close();
    });
    footer.append(button);
    return footer;
  }

  async function loadDeviceTasks({preserve=true}={}){
    if(access.canRead===false)return;
    const generation=++taskGeneration;
    taskState.loading=true;
    taskState.error=null;
    renderDeviceTasks();
    try{
      const page=await repository.listTasks({subSysId:String(device?.id||"")});
      if(destroyed||generation!==taskGeneration)return;
      taskState.items=[...(page?.items||[])];
      taskState.loaded=true;
    }catch(error){
      if(destroyed||generation!==taskGeneration)return;
      taskState.error=error;
      if(!preserve){
        taskState.items=[];
        taskState.loaded=false;
      }
    }finally{
      if(!destroyed&&generation===taskGeneration){
        taskState.loading=false;
        renderDeviceTasks();
      }
    }
  }

  async function loadDeviceTaskDetail(task,{preserve=false}={}){
    if(!task)return;
    const generation=++taskDetailGeneration;
    taskState.detailTask=task;
    taskState.detailLoading=true;
    taskState.detailError=null;
    if(!preserve)taskState.detail=null;
    renderDeviceTasks();
    try{
      const detail=await repository.getTask(task.id);
      if(destroyed||generation!==taskDetailGeneration)return;
      if(!detail)throw new Error("This balance task is no longer available.");
      taskState.detail=detail;
    }catch(error){
      if(destroyed||generation!==taskDetailGeneration)return;
      taskState.detailError=error;
    }finally{
      if(!destroyed&&generation===taskDetailGeneration){
        taskState.detailLoading=false;
        renderDeviceTasks();
      }
    }
  }

  function runDeviceTaskAction(task,targetStatus){
    pendingDeviceTaskIds.add(task.id);
    const row=tasksView.querySelector(
      `.cell-balance-device-task-row[data-task-id="${CSS.escape(task.id)}"]`
    );
    if(row){
      for(const button of row.querySelectorAll("button"))button.disabled=true;
    }
    tasksView.querySelectorAll(".cell-balance-device-task-detail-top button").forEach(button=>{
      button.disabled=true;
    });
    return enqueueTaskOperation(async()=>{
      try{
        const updated=await repository.updateTaskStatus(task.id,targetStatus);
        if(!updated)throw new Error("The balance service rejected the status change.");
        toast(
          targetStatus==="PAUSE"
            ?"Balance task paused"
            :targetStatus==="RESTART"
              ?"Balance task continued"
              :"Balance task ended"
        );
        if(taskState.detail&&taskState.detailTask?.id===task.id){
          await loadDeviceTaskDetail({
            ...taskState.detailTask,
            status:targetStatus==="RESTART"?"PROCESSING":targetStatus
          },{preserve:true});
        }
        await loadDeviceTasks({preserve:true});
        onTasksChanged?.();
      }catch{
        toast("Could not update balance task");
        renderDeviceTasks();
      }finally{
        pendingDeviceTaskIds.delete(task.id);
        renderDeviceTasks();
      }
    });
  }

  function selectedTotal(){
    return clusters.reduce(
      (total,cluster)=>total+cluster.cells.reduce(
        (clusterTotal,cell)=>clusterTotal+cell.balanceData.filter(Boolean).length,
        0
      ),
      0
    );
  }

  function selectedInCluster(index=activeClusterIndex){
    return (clusters[index]?.cells||[]).reduce(
      (total,cell)=>total+cell.balanceData.filter(Boolean).length,
      0
    );
  }

  function updateSummary(){
    const total=selectedTotal();
    summary.textContent=`${clusters.length} cluster${clusters.length===1?"":"s"} · ${total} cell${total===1?"":"s"} selected`;
    if(access.canWrite)create.disabled=loading||submitting||total===0;
  }

  function showError(message){
    error.textContent=message;
    error.hidden=!message;
  }

  function syncClusterTabState(){
    for(const tab of tabsHost.querySelectorAll(".cell-balance-create-cluster-tab")){
      const active=Number(tab.dataset.clusterIndex)===activeClusterIndex;
      tab.classList.toggle("is-active",active);
      tab.setAttribute("aria-pressed",String(active));
      tab.tabIndex=active?0:-1;
    }
  }

  function syncClusterSelection(){
    const cluster=clusters[activeClusterIndex];
    if(!cluster)return;
    const content=cardBody.querySelector(".cell-balance-create-cell-list");
    if(!content)return;
    for(const row of content.querySelectorAll(".cell-balance-create-bmu")){
      const bmuIndex=Number(row.dataset.bmuIndex);
      const cell=cluster.cells.find(item=>item.bmuIndex===bmuIndex);
      if(!cell)continue;
      const count=cell.balanceData.filter(Boolean).length;
      const rowCount=row.querySelector(".cell-balance-create-row-count");
      if(rowCount)rowCount.textContent=`${count}/${cell.cellCount} selected`;
      for(const button of row.querySelectorAll(".cell-balance-create-cell")){
        const cellIndex=Number(button.dataset.cellIndex);
        const selected=Boolean(cell.balanceData[cellIndex]);
        button.classList.toggle("is-selected",selected);
        button.setAttribute("aria-pressed",String(selected));
      }
      const selectAll=row.querySelector('[data-row-action="select"]');
      const reset=row.querySelector('[data-row-action="reset"]');
      if(selectAll)selectAll.disabled=!access.canWrite||submitting||count===cell.cellCount;
      if(reset)reset.disabled=!access.canWrite||submitting||count===0;
    }
    const countNode=cardBody.querySelector(".cell-balance-create-cluster-count");
    if(countNode){
      countNode.textContent=`${selectedInCluster()}/${clusterControlCount(cluster)} selected`;
    }
    const selectAll=cardBody.querySelector('[data-cluster-action="select"]');
    const reset=cardBody.querySelector('[data-cluster-action="reset"]');
    if(selectAll)selectAll.disabled=!access.canWrite||submitting||selectedInCluster()===clusterControlCount(cluster);
    if(reset)reset.disabled=!access.canWrite||submitting||selectedInCluster()===0;
    updateSummary();
  }

  function clusterControlCount(cluster){
    return cluster.cells.reduce((total,cell)=>total+cell.cellCount,0);
  }

  function toggleCell(bmuIndex,cellIndex){
    if(!access.canWrite||submitting)return;
    const cell=clusters[activeClusterIndex]?.cells.find(item=>item.bmuIndex===bmuIndex);
    if(!cell)return;
    cell.balanceData[cellIndex]=cell.balanceData[cellIndex]?0:1;
    hasUnsavedSelection=true;
    showError("");
    syncClusterSelection();
  }

  function setRow(bmuIndex,value){
    if(!access.canWrite||submitting)return;
    const cell=clusters[activeClusterIndex]?.cells.find(item=>item.bmuIndex===bmuIndex);
    if(!cell)return;
    cell.balanceData.fill(value);
    hasUnsavedSelection=true;
    showError("");
    syncClusterSelection();
  }

  function setCluster(value){
    if(!access.canWrite||submitting)return;
    const cluster=clusters[activeClusterIndex];
    if(!cluster)return;
    for(const cell of cluster.cells)cell.balanceData.fill(value);
    hasUnsavedSelection=true;
    showError("");
    syncClusterSelection();
  }

  function createInlineAction(label,action,onClick){
    const button=text("button","cell-balance-create-inline-action wd-control-state");
    button.type="button";
    button.textContent=label;
    button.dataset.action=action;
    button.addEventListener("click",onClick);
    return button;
  }

  function renderActiveCluster(){
    const cluster=clusters[activeClusterIndex];
    if(!cluster)return;
    syncClusterTabState();
    feedback?.destroy();
    feedback=null;
    cardBody.replaceChildren();
    if(!viewport){
      viewport=text("div","cell-balance-create-scroll");
    }
    const host=text("div","cell-balance-create-scroll-host");
    clusterContent=text("div","cell-balance-create-cluster-content");
    clusterContent.id=`cell-balance-cluster-${activeClusterIndex}`;
    const clusterHead=text("header","cell-balance-create-cluster-head");
    const identity=text("div","cell-balance-create-cluster-identity");
    identity.append(
      text(
        "strong",
        "cell-balance-create-cluster-title",
        `BMS ${String(activeClusterIndex+1).padStart(2,"0")}`,
        "Footnote/Emphasized"
      ),
      text(
        "span",
        "cell-balance-create-cluster-sn",
        cluster.bcuSn||"--",
        "Footnote/Regular"
      )
    );
    const controls=text("div","cell-balance-create-cluster-actions");
    const clusterCount=text(
      "span",
      "cell-balance-create-cluster-count",
      "",
      "Footnote/Regular"
    );
    const selectAll=createInlineAction("Select all","select",()=>setCluster(1));
    selectAll.dataset.clusterAction="select";
    selectAll.setAttribute("aria-label",`Select all cells in BMS ${String(activeClusterIndex+1).padStart(2,"0")}`);
    const reset=createInlineAction("Reset","reset",()=>setCluster(0));
    reset.dataset.clusterAction="reset";
    reset.setAttribute("aria-label",`Reset BMS ${String(activeClusterIndex+1).padStart(2,"0")}`);
    controls.append(clusterCount,selectAll,reset);
    clusterHead.append(identity,controls);
    const cellList=text("div","cell-balance-create-cell-list");
    for(const cell of cluster.cells){
      const row=text("section","cell-balance-create-bmu");
      row.dataset.bmuIndex=String(cell.bmuIndex);
      const rowHead=text("header","cell-balance-create-bmu-head");
      const rowIdentity=text("div","cell-balance-create-bmu-identity");
      rowIdentity.append(
        text(
          "strong",
          "cell-balance-create-bmu-index",
          String(cell.bmuIndex).padStart(2,"0"),
          "Caption1/Emphasized"
        ),
        text(
          "span",
          "cell-balance-create-bmu-sn",
          cell.bmuSn||"--",
          "Caption1/Regular"
        )
      );
      const rowControls=text("div","cell-balance-create-row-actions");
      const rowCount=text(
        "span",
        "cell-balance-create-row-count",
        "",
        "Caption1/Regular"
      );
      const selectRow=createInlineAction("Select all","select",()=>setRow(cell.bmuIndex,1));
      selectRow.dataset.rowAction="select";
      selectRow.setAttribute("aria-label",`Select all cells in BMU ${String(cell.bmuIndex).padStart(2,"0")}`);
      const resetRow=createInlineAction("Reset","reset",()=>setRow(cell.bmuIndex,0));
      resetRow.dataset.rowAction="reset";
      resetRow.setAttribute("aria-label",`Reset BMU ${String(cell.bmuIndex).padStart(2,"0")}`);
      rowControls.append(rowCount,selectRow,resetRow);
      rowHead.append(rowIdentity,rowControls);
      const cellGrid=text("div","cell-balance-create-cell-grid");
      for(let cellIndex=0;cellIndex<cell.cellCount;cellIndex+=1){
        const button=text("button","cell-balance-create-cell");
        button.type="button";
        button.dataset.cellIndex=String(cellIndex);
        button.tabIndex=cellIndex===0?0:-1;
        button.setAttribute("aria-label",`Cell ${cellIndex+1}`);
        button.title=`Cell ${cellIndex+1}`;
        button.disabled=!access.canWrite||submitting;
        button.append(text(
          "span",
          "cell-balance-create-cell-index",
          String(cellIndex+1),
          "Caption2/Regular"
        ));
        button.addEventListener("click",()=>toggleCell(cell.bmuIndex,cellIndex));
        cellGrid.append(button);
      }
      cellGrid.addEventListener("keydown",event=>{
        if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
        const buttons=[...cellGrid.querySelectorAll(".cell-balance-create-cell")];
        if(!buttons.length)return;
        event.preventDefault();
        const current=buttons.indexOf(document.activeElement);
        const next=event.key==="Home"
          ?0
          :event.key==="End"
            ?buttons.length-1
            :(Math.max(0,current)+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
        for(const button of buttons)button.tabIndex=-1;
        buttons[next].tabIndex=0;
        buttons[next].focus({preventScroll:true});
      });
      row.append(rowHead,cellGrid);
      cellList.append(row);
    }
    clusterContent.append(clusterHead,cellList);
    viewport.replaceChildren(clusterContent);
    host.append(viewport);
    cardBody.append(host);
    feedback=createScrollFeedback({
      host,
      viewport,
      content:clusterContent,
      visibility:"hover",
      preserveBottomOnShrink:true,
      bottomInset:8
    });
    syncClusterSelection();
    requestAnimationFrame(()=>{
      viewport.scrollTop=0;
      feedback?.sync();
    });
  }

  function renderClusterTabs(){
    tabsHost.replaceChildren();
    tabsHost.hidden=clusters.length<=1;
    clusters.forEach((cluster,index)=>{
      const tab=text("button","cell-balance-create-cluster-tab wd-control-state");
      tab.type="button";
      tab.dataset.clusterIndex=String(index);
      tab.setAttribute("aria-pressed",String(index===activeClusterIndex));
      const label=`BMS ${String(index+1).padStart(2,"0")}`;
      tab.append(text("span","wd-control-label",label,"Footnote/Medium"));
      if(cluster.bcuSn){
        tab.title=`${label}: ${cluster.bcuSn}`;
      }
      tab.addEventListener("click",()=>{
        if(activeClusterIndex===index)return;
        activeClusterIndex=index;
        renderActiveCluster();
      });
      tabsHost.append(tab);
    });
    syncClusterTabState();
  }

  function renderClusters(){
    skeletonSession?.settle();
    skeletonSession=null;
    feedback?.destroy();
    feedback=null;
    viewport=null;
    clusterContent=null;
    activeClusterIndex=Math.min(activeClusterIndex,Math.max(0,clusters.length-1));
    if(access.canRead===false){
      const state=text("div","cell-balance-create-state");
      state.append(
        text("h4","cell-balance-create-state-title","Access restricted","Headline/Regular"),
        text(
          "p",
          "cell-balance-create-state-copy",
          "Your account does not have permission to read cell balance data for this battery.",
          "Footnote/Regular"
        )
      );
      cardBody.replaceChildren(state);
      tabsHost.replaceChildren();
      tabsHost.hidden=true;
      summary.textContent="Read access required";
      cyclesInput.disabled=true;
      create.disabled=true;
      return;
    }
    if(!clusters.length){
      const state=text("div","cell-balance-create-state");
      state.append(
        text("h4","cell-balance-create-state-title","No cells found","Headline/Regular"),
        text(
          "p",
          "cell-balance-create-state-copy",
          "No selectable battery cells are available for this device.",
          "Footnote/Regular"
        )
      );
      cardBody.replaceChildren(state);
      tabsHost.replaceChildren();
      tabsHost.hidden=true;
      summary.textContent="0 clusters";
      cyclesInput.disabled=true;
      create.disabled=true;
      return;
    }
    cyclesInput.disabled=!access.canWrite;
    renderClusterTabs();
    renderActiveCluster();
  }

  function renderLoading(){
    feedback?.destroy();
    feedback=null;
    viewport=null;
    clusterContent=null;
    tabsHost.replaceChildren();
    tabsHost.hidden=true;
    cardBody.replaceChildren();
    const state=text("div","cell-balance-create-loading");
    const head=text("div","cell-balance-create-loading-head");
    head.dataset.skeleton="text";
    const body=text("div","cell-balance-create-loading-body");
    body.dataset.skeleton="table";
    state.append(head,body);
    cardBody.append(state);
    skeletonSession?.destroy();
    skeletonSession=mountSkeletons({root:cardBody,delay:100});
    summary.textContent="Loading…";
    cyclesInput.disabled=true;
    if(access.canWrite)create.disabled=true;
  }

  function renderLoadError(loadError){
    skeletonSession?.settle();
    skeletonSession=null;
    tabsHost.replaceChildren();
    tabsHost.hidden=true;
    const state=text("div","cell-balance-create-state");
    state.append(
      text("h4","cell-balance-create-state-title","Cell data unavailable","Headline/Regular"),
      text(
        "p",
        "cell-balance-create-state-copy",
        apiUserMessage(loadError),
        "Footnote/Regular"
      )
    );
    const retry=createStandardButton({label:"Retry",className:"cell-balance-create-retry"});
    modal.registerSurface(retry,18);
    retry.addEventListener("click",()=>void loadCells());
    state.append(retry);
    cardBody.replaceChildren(state);
    summary.textContent="Unavailable";
    cyclesInput.disabled=true;
    if(access.canWrite)create.disabled=true;
  }

  async function loadCells(){
    if(loading||destroyed||access.canRead===false)return;
    loading=true;
    const generation=++loadGeneration;
    showError("");
    renderLoading();
    try{
      const rows=await repository.getCellConfiguration(device?.id);
      if(destroyed||generation!==loadGeneration)return;
      clusters=cloneClusters(rows);
      loading=false;
      renderClusters();
    }catch(loadError){
      if(destroyed||generation!==loadGeneration)return;
      renderLoadError(loadError);
    }finally{
      if(generation===loadGeneration)loading=false;
    }
  }

  function payload(){
    return buildCellBalanceTaskPayload(clusters,cyclesInput.value);
  }

  async function submit(){
    if(!access.canWrite||loading||submitting)return;
    const tasks=payload();
    if(!tasks.length){
      showError("Select at least one cell before starting balancing.");
      cardBody.querySelector(".cell-balance-create-cell")?.focus({preventScroll:true});
      return;
    }
    submitting=true;
    showError("");
    cyclesInput.disabled=true;
    cancel.disabled=true;
    create.disabled=true;
    create.setAttribute("aria-busy","true");
    setControlLabel(create,"Starting…");
    try{
      const created=await repository.createTasks(tasks,{device,plant});
      if(!created)throw new Error("The cell balance service rejected the request.");
      for(const cluster of clusters){
        for(const cell of cluster.cells)cell.balanceData.fill(0);
      }
      hasUnsavedSelection=false;
      toast("Cell balance task created");
      onCreated?.({device,plant,payload:tasks});
      taskState.loaded=false;
      if(!tasksView.hidden){
        void loadDeviceTasks({preserve:true});
      }
      submitting=false;
      cyclesInput.disabled=!access.canWrite;
      cancel.disabled=false;
      create.removeAttribute("aria-busy");
      setControlLabel(create,"Start balancing");
      syncClusterSelection();
    }catch(submitError){
      showError(apiUserMessage(submitError));
      toast("Could not create cell balance task");
      submitting=false;
      cyclesInput.disabled=!access.canWrite;
      cancel.disabled=false;
      create.removeAttribute("aria-busy");
      setControlLabel(create,"Start balancing");
      updateSummary();
    }
  }

  cyclesInput.addEventListener("change",()=>{
    cyclesInput.value=String(clampCycles(cyclesInput.value));
    hasUnsavedSelection=true;
  });
  cyclesInput.addEventListener("input",()=>{
    hasUnsavedSelection=true;
    showError("");
  });
  cancel.addEventListener("click",()=>modal.close());
  create.addEventListener("click",()=>void submit());

  if(access.canRead===false){
    renderClusters();
  }else{
    void loadCells();
  }
  return modal;
}
