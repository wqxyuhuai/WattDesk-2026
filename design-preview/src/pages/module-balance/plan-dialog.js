import {createTextElement as text} from "../../foundations/dom.js";
import {createStandardButton,setControlLabel} from "../../components/controls.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {
  SETTINGS_ICON_FILES,
  assetURL,
  createIcon,
  createMaskedIcon,
  opaqueMaskURL,
} from "../../components/icons.js";
import {createSegmentedControl} from "../../components/segmented-control.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {mountSkeletons} from "../../components/skeleton.js";
import {createTimeLabel} from "../../components/time-label.js";
import {apiUserMessage} from "../../services/api-errors.js";
import {timeZoneForPlant} from "../plants/plant-timezone.js";
import {createSerialQueue} from "../../foundations/serial-queue.js";

const MODULE_LIMIT = 2;

function clampHours(value) {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) ? Math.max(1, parsed) : 1;
}

function moduleIndex(module, index) {
  return Number.isFinite(module?.bmuIndex)
    ? module.bmuIndex
    : index + 1;
}

function voltageText(value) {
  return Number.isFinite(value) ? `${value.toFixed(3)} V` : "--";
}

function taskActive(task) {
  return task?.status === "ACTIVE";
}

function taskMode(task) {
  return Number(task?.triggerMode) === 0 ? "Automatic" : "Manual";
}

function taskBalanceTime(task) {
  const hours = Number(task?.balanceTime);
  if (!Number.isFinite(hours)) return "--";
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

export function openModuleBalancePlanDialog({
  glass,
  repository,
  device,
  plant,
  access = {canRead: true, canWrite: true},
  toast = () => {},
  onCreated = null,
  onTasksChanged = null,
}) {
  const root = text("div", "module-balance-plan-dialog-content wd-balance-dialog-content");
  const viewSwitch = text("div", "module-balance-plan-view-switch");
  const viewControl = createSegmentedControl({
    items: [
      {id: "create", label: "Create plan"},
      {
        id: "history",
        label: "Task history",
        disabled: access.canInspect === false || access.canRead === false,
      },
    ],
    value: "create",
    label: "Module balance views",
    className: "module-balance-plan-view-tabs wd-segmented-control--dialog-tabs",
    glass,
    onChange(id) {
      setView(id);
    },
  });
  viewSwitch.append(viewControl.element);
  viewControl.element
    .querySelector('[data-value="history"]')
    ?.addEventListener("click", () => {
      if (activeView === "history") returnToHistoryList();
    });

  const createView = text("section", "module-balance-plan-view module-balance-plan-view--create");
  const toolbar = text("div", "module-balance-plan-toolbar");
  const timeField = text("label", "plants-device-field module-balance-plan-time-field");
  const timeLabel = text(
    "span",
    "plants-device-field-label module-balance-plan-time-label",
    "Balance time",
    "Caption1/Emphasized"
  );
  const timeControl = text(
    "span",
    "plants-device-field-control module-balance-plan-time-control wd-edit-field wd-edit-field--adaptive"
  );
  const timeInput = text("input", "module-balance-plan-time-input");
  timeInput.type = "number";
  timeInput.min = "1";
  timeInput.step = "1";
  timeInput.value = "1";
  timeInput.inputMode = "numeric";
  timeInput.setAttribute("aria-label", "Balance time in hours");
  timeControl.append(
    timeInput,
    text("span", "plants-device-field-unit module-balance-plan-time-unit", "hours", "Footnote/Regular")
  );
  const helper = text(
    "span",
    "module-balance-plan-helper",
    "",
    "Caption1/Regular"
  );
  helper.hidden = true;
  helper.setAttribute("role", "alert");
  timeField.append(timeLabel, timeControl, helper);
  toolbar.append(timeField);

  const error = text("p", "module-balance-plan-error");
  error.hidden = true;
  error.setAttribute("role", "alert");

  const card = text("section", "module-balance-plan-card wd-discussion-card");
  const cardHead = text("header", "module-balance-plan-card-head");
  const cardTitle = text(
    "h3",
    "module-balance-plan-card-title",
    "Battery modules",
    "Footnote/Emphasized"
  );
  const summary = text("span", "module-balance-plan-summary", "Loading…", "Footnote/Regular");
  cardHead.append(cardTitle, summary);
  const cardBody = text("div", "module-balance-plan-card-body");
  card.append(cardHead, cardBody);

  const actions = text("footer", "wd-dialog-actions module-balance-plan-actions");
  const cancel = createStandardButton({
    label: access.canWrite ? "Cancel" : "Close",
  });
  const create = createStandardButton({
    label: "Start balancing",
    variant: "primary",
    className: "module-balance-plan-create",
  });
  actions.append(cancel, ...(access.canWrite ? [create] : []));
  createView.append(toolbar, error, card, actions);

  const historyView = text("section", "module-balance-plan-view module-balance-plan-view--history");
  historyView.hidden = true;
  const historyStatus = text(
    "span",
    "module-balance-plan-visually-hidden",
    "Not loaded",
    "Footnote/Regular",
  );
  historyStatus.setAttribute("role", "status");
  historyStatus.setAttribute("aria-live", "polite");
  const historyBody = text("div", "module-balance-plan-history-content");
  const historyActions = text("footer", "wd-dialog-actions module-balance-plan-actions module-balance-plan-history-actions");
  const historyBack = createStandardButton({
    label: "Back to tasks",
    className: "module-balance-plan-history-back",
  });
  const historyEnd = createStandardButton({
    label: "End task",
    variant: "danger-solid",
    className: "module-balance-plan-history-end",
  });
  const historyClose = createStandardButton({
    label: "Close",
    className: "module-balance-plan-history-close",
  });
  historyBack.hidden = true;
  historyEnd.hidden = true;
  historyActions.append(historyBack, historyEnd, historyClose);
  historyView.append(historyStatus, historyBody, historyActions);
  root.append(viewSwitch, createView, historyView);

  let clusters = [];
  let selection = new Map();
  let feedback = null;
  let skeletonSession = null;
  let loading = false;
  let submitting = false;
  let destroyed = false;
  let hasUnsavedSelection = false;
  let discardConfirmationOpen = false;
  let allowClose = false;
  let loadGeneration = 0;
  let activeView = "create";
  let historyFeedback = null;
  let historySkeleton = null;
  let historyGeneration = 0;
  let historyDetailGeneration = 0;
  const historyWriteQueue = createSerialQueue();
  const endingTaskIds = new Set();
  const historyExpanded = {ongoing: true, finished: true};
  const historyState = {
    loaded: false,
    loading: false,
    error: null,
    items: [],
    listTask: null,
    detail: null,
    detailLoading: false,
    detailError: null,
  };
  const productSn = String(
    device?.productSn || device?.raw?.productSn || device?.serial || ""
  ).trim();
  const historyTimeZone = timeZoneForPlant(plant);
  const disclosureDisposers = [];
  const historyDisclosureDisposers = [];

  const modal = createModalDialog({
    glass,
    title: "Module balance",
    titleIcon: createDialogTitleIcon(
      createMaskedIcon(
        opaqueMaskURL("module-balance.svg"),
        "plants-device-dialog-title-glyph"
      )
    ),
    className: "module-balance-plan-dialog wd-balance-dialog",
    content: root,
    onBeforeClose: () => {
      if (submitting) return false;
      if (allowClose || destroyed || !hasUnsavedSelection) return true;
      if (discardConfirmationOpen) return false;
      discardConfirmationOpen = true;
      createConfirmDialog({
        glass,
        title: "Discard unsaved balance plan?",
        description: "The modules or duration in this plan have not been started. Discard them and close this dialog?",
        confirmLabel: "Discard",
        cancelLabel: "Stay",
        danger: true,
        onCancel: () => {
          discardConfirmationOpen = false;
        },
        onConfirm: () => {
          discardConfirmationOpen = false;
          allowClose = true;
          modal.close();
        },
        onClose: () => {
          discardConfirmationOpen = false;
        },
      });
      return false;
    },
    onClose: () => {
      destroyed = true;
      loadGeneration += 1;
      historyGeneration += 1;
      historyDetailGeneration += 1;
      skeletonSession?.destroy();
      historySkeleton?.destroy();
      historyFeedback?.destroy();
      feedback?.destroy();
      viewControl.destroy();
      for (const dispose of disclosureDisposers.splice(0)) dispose();
      for (const dispose of historyDisclosureDisposers.splice(0)) dispose();
    },
  });
  modal.registerSurface(cancel, 18);
  if (access.canWrite) modal.registerSurface(create, 18);
  modal.registerSurface(historyBack, 18);
  modal.registerSurface(historyEnd, 18);
  modal.registerSurface(historyClose, 18);

  function clearDisclosures() {
    for (const dispose of disclosureDisposers.splice(0)) dispose();
  }

  function clearHistoryDisclosures() {
    for (const dispose of historyDisclosureDisposers.splice(0)) dispose();
  }

  function destroyFeedback() {
    feedback?.destroy();
    feedback = null;
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }

  function showValidationError(message) {
    helper.textContent = message;
    helper.hidden = !message;
    helper.classList.toggle("is-error", Boolean(message));
  }

  function selectedTotal() {
    return [...selection.values()].reduce((total, indexes) => total + indexes.size, 0);
  }

  function updateSummary() {
    const total = selectedTotal();
    summary.textContent = `${clusters.length} cluster${clusters.length === 1 ? "" : "s"} · ${total} selected`;
    for (const node of cardBody.querySelectorAll(".module-balance-plan-cluster-head")) {
      const clusterIndex = Number(node.dataset.clusterIndex);
      const count = selection.get(clusterIndex)?.size || 0;
      const countNode = node.querySelector(".module-balance-plan-cluster-count");
      if (countNode) countNode.textContent = `${count}/${MODULE_LIMIT} selected`;
    }
    if (access.canWrite) {
      create.disabled = loading || submitting || total === 0;
    }
  }

  function updateRowSelection(clusterIndex, index) {
    const selected = selection.get(clusterIndex);
    for (const row of cardBody.querySelectorAll(
      `.module-balance-plan-row[data-cluster-index="${clusterIndex}"]`
    )) {
      const rowIndex = Number(row.dataset.moduleIndex);
      const isSelected = Boolean(selected?.has(rowIndex));
      row.classList.toggle("is-selected", isSelected);
      const checkbox = row.querySelector('input[type="checkbox"]');
      if (checkbox) checkbox.checked = isSelected;
    }
    updateSummary();
  }

  function setSelectionDisabled(disabled) {
    for (const checkbox of cardBody.querySelectorAll('input[type="checkbox"]')) {
      checkbox.disabled = disabled || !access.canWrite || loading || submitting;
    }
  }

  function selectModule(clusterIndex, index, checked) {
    if (!access.canWrite || loading || submitting) return;
    showError("");
    showValidationError("");
    let selected = selection.get(clusterIndex);
    if (!selected) {
      selected = new Set();
      selection.set(clusterIndex, selected);
    }
    if (!checked) {
      if (!selected.has(index)) return;
      selected.delete(index);
    } else {
      if (selected.has(index)) return;
      if (selected.size >= MODULE_LIMIT) {
        selected.delete(selected.values().next().value);
      }
      selected.add(index);
    }
    hasUnsavedSelection = true;
    updateRowSelection(clusterIndex, index);
  }

  function createCluster(cluster, clusterIndex, clusterContent) {
    const group = text("section", "module-balance-plan-cluster");
    const head = text("div", "module-balance-plan-cluster-head");
    head.dataset.clusterIndex = String(clusterIndex);
    const toggle = text("button", "module-balance-plan-cluster-toggle wd-control-state");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "true");
    const title = text(
      "span",
      "module-balance-plan-cluster-title",
      `BMS ${String(clusterIndex + 1).padStart(2, "0")}`,
      "Footnote/Emphasized"
    );
    const sn = text(
      "span",
      "module-balance-plan-cluster-sn",
      cluster.bcuSn || "--",
      "Footnote/Regular"
    );
    const count = text(
      "span",
      "module-balance-plan-cluster-count",
      `0/${MODULE_LIMIT} selected`,
      "Footnote/Regular"
    );
    const chevron = createMaskedIcon(
      opaqueMaskURL("asset-14.svg"),
      "module-balance-plan-chevron"
    );
    toggle.append(title, sn, count, chevron);
    head.append(toggle);

    const detail = text("div", "module-balance-plan-cluster-detail");
    const contentId = `module-balance-plan-cluster-${Math.random().toString(36).slice(2)}`;
    detail.id = contentId;
    toggle.setAttribute("aria-controls", contentId);

    const table = text("table", "module-balance-plan-table");
    const caption = text(
      "caption",
      "module-balance-plan-visually-hidden",
      `${title.textContent} battery modules`,
      "Caption2/Regular"
    );
    const headRow = text("tr");
    for (const [label, className] of [
      ["Module", "is-module"],
      ["BMU SN", "is-sn"],
      ["Voltage", "is-voltage"],
      ["Select", "is-select"],
    ]) {
      headRow.append(text(
        "th",
        ["module-balance-plan-heading", className].join(" "),
        label,
        "Caption1/Regular"
      ));
    }
    const thead = text("thead");
    thead.append(headRow);
    const tbody = text("tbody");
    for (const [index, module] of cluster.modules.entries()) {
      const row = text("tr", "module-balance-plan-row");
      row.dataset.clusterIndex = String(clusterIndex);
      row.dataset.moduleIndex = String(index);
      const moduleCell = text(
        "td",
        "module-balance-plan-cell module-balance-plan-module",
        String(moduleIndex(module, index)).padStart(2, "0"),
        "Footnote/Medium"
      );
      const snCell = text(
        "td",
        "module-balance-plan-cell module-balance-plan-sn",
        undefined,
        "Footnote/Regular"
      );
      snCell.title = module.bmuSn || "--";
      const snContent = text("span", "module-balance-plan-sn-content");
      if (module.isBalance) {
        const active = createMaskedIcon(
          assetURL(SETTINGS_ICON_FILES.selectedCheck),
          {className: "module-balance-plan-active-icon", ariaHidden: false}
        );
        active.setAttribute("role", "img");
        active.setAttribute("aria-label", "Currently balancing");
        active.title = "Currently balancing";
        snContent.append(active);
      }
      snContent.append(text(
        "span",
        "module-balance-plan-sn-value",
        module.bmuSn || "--",
        "Footnote/Regular"
      ));
      snCell.append(snContent);
      const voltage = text(
        "td",
        "module-balance-plan-cell module-balance-plan-voltage",
        voltageText(module.voltage),
        "Footnote/Regular"
      );
      const selectCell = text("td", "module-balance-plan-cell module-balance-plan-select");
      const checkbox = text("input", "module-balance-plan-checkbox");
      checkbox.type = "checkbox";
      checkbox.disabled = !access.canWrite || loading || submitting;
      checkbox.setAttribute(
        "aria-label",
        `Select module ${moduleIndex(module, index)}${module.bmuSn ? `, ${module.bmuSn}` : ""} in ${title.textContent}`
      );
      selectCell.append(checkbox, text("span", "module-balance-plan-checkbox-mark"));
      row.append(moduleCell, snCell, voltage, selectCell);
      row.addEventListener("click", () => {
        if (checkbox.disabled) return;
        checkbox.checked = !checkbox.checked;
        selectModule(clusterIndex, index, checkbox.checked);
      });
      checkbox.addEventListener("click", event => event.stopPropagation());
      checkbox.addEventListener("change", () =>
        selectModule(clusterIndex, index, checkbox.checked)
      );
      tbody.append(row);
    }
    table.append(caption, thead, tbody);
    detail.append(table);
    detail.hidden = false;
    detail.inert = false;
    disclosureDisposers.push(bindDisclosure(toggle, detail));
    group.append(head, detail);
    clusterContent.append(group);
  }

  function renderClusters() {
    clearDisclosures();
    destroyFeedback();
    skeletonSession?.destroy();
    skeletonSession = null;
    cardBody.replaceChildren();
    if (access.canRead === false) {
      const state = text("div", "module-balance-plan-state");
      state.append(
        text("h4", "module-balance-plan-state-title", "Access restricted", "Headline/Regular"),
        text(
          "p",
          "module-balance-plan-state-copy",
          "Your account does not have permission to read module balance data for this battery.",
          "Footnote/Regular"
        )
      );
      cardBody.append(state);
      summary.textContent = "Read access required";
      if (access.canWrite) create.disabled = true;
      return;
    }
    if (!clusters.length) {
      const state = text("div", "module-balance-plan-state");
      state.append(
        text("h4", "module-balance-plan-state-title", "No modules found", "Headline/Regular"),
        text(
          "p",
          "module-balance-plan-state-copy",
          "No battery modules are available for this device.",
          "Footnote/Regular"
        )
      );
      cardBody.append(state);
      summary.textContent = "0 clusters";
      if (access.canWrite) create.disabled = true;
      return;
    }

    const host = text("div", "module-balance-plan-scroll-host");
    const viewport = text("div", "module-balance-plan-scroll");
    const content = text("div", "module-balance-plan-clusters");
    clusters.forEach((cluster, clusterIndex) =>
      createCluster(cluster, clusterIndex, content)
    );
    viewport.append(content);
    host.append(viewport);
    cardBody.append(host);
    feedback = createScrollFeedback({
      host,
      viewport,
      content,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
      topFade: 24,
    });
    updateSummary();
    requestAnimationFrame(() => feedback?.sync());
  }

  function renderLoading() {
    clearDisclosures();
    destroyFeedback();
    cardBody.replaceChildren();
    const loadingState = text("div", "module-balance-plan-loading");
    const summarySkeleton = text("div", "module-balance-plan-loading-summary");
    summarySkeleton.dataset.skeleton = "text";
    const tableSkeleton = text("div", "module-balance-plan-loading-table");
    tableSkeleton.dataset.skeleton = "table";
    loadingState.append(summarySkeleton, tableSkeleton);
    cardBody.append(loadingState);
    skeletonSession?.destroy();
    skeletonSession = mountSkeletons({root: cardBody, delay: 100});
    summary.textContent = "Loading…";
    timeInput.disabled = true;
    if (access.canWrite) create.disabled = true;
  }

  function renderLoadError(loadError) {
    skeletonSession?.settle();
    skeletonSession = null;
    const state = text("div", "module-balance-plan-state");
    state.append(
      text("h4", "module-balance-plan-state-title", "Module data unavailable", "Headline/Regular"),
      text(
        "p",
        "module-balance-plan-state-copy",
        apiUserMessage(loadError),
        "Footnote/Regular"
      )
    );
    const retry = createStandardButton({
      label: "Retry",
      className: "module-balance-plan-retry",
    });
    modal.registerSurface(retry, 18);
    retry.addEventListener("click", () => void loadModules());
    state.append(retry);
    cardBody.replaceChildren(state);
    summary.textContent = "Unavailable";
    timeInput.disabled = true;
    if (access.canWrite) create.disabled = true;
  }

  async function loadModules() {
    if (loading || destroyed || access.canRead === false) return;
    loading = true;
    const generation = ++loadGeneration;
    showError("");
    renderLoading();
    try {
      const productSn = device?.productSn || device?.raw?.productSn || device?.serial;
      if (!productSn) throw new Error("This battery has no product serial number.");
      const rows = await repository.getModules(productSn);
      if (destroyed || generation !== loadGeneration) return;
      clusters = [...rows];
      selection = new Map(clusters.map((_, index) => [index, new Set()]));
      timeInput.disabled = false;
      loading = false;
      renderClusters();
    } catch (loadError) {
      if (destroyed || generation !== loadGeneration) return;
      renderLoadError(loadError);
    } finally {
      if (generation === loadGeneration) loading = false;
    }
  }

  function historyTime(value, className = "module-balance-plan-history-time") {
    return value
      ? createTimeLabel(value, {
        typeStyle: "Footnote/Regular",
        className,
        timeZone: historyTimeZone,
      })
      : text("span", className, "--", "Footnote/Regular");
  }

  function createTaskStatus(task) {
    const active = taskActive(task);
    const pill = text("span", "module-balance-plan-history-status");
    pill.dataset.status = active ? "active" : "finished";
    pill.setAttribute("aria-label", `Status: ${active ? "Ongoing" : "Finished"}`);
    pill.append(
      text("span", "module-balance-plan-history-status-dot"),
      text("span", "", active ? "Ongoing" : "Finished", "Caption1/Emphasized")
    );
    return pill;
  }

  function createHistoryState(title, copy, {retry = null} = {}) {
    const state = text("div", "module-balance-state module-balance-plan-history-state");
    state.append(
      createMaskedIcon(
        opaqueMaskURL("module-balance.svg"),
        "module-balance-state-icon"
      ),
      text("h3", "module-balance-state-title", title, "Headline/Regular"),
      text("p", "module-balance-state-copy", copy, "Footnote/Regular")
    );
    if (retry) {
      const button = createStandardButton({
        label: "Retry",
        className: "module-balance-state-action",
      });
      modal.registerSurface(button, 18);
      button.addEventListener("click", retry);
      state.append(button);
    }
    return state;
  }

  function openEndConfirmation(task, trigger, {detail = false} = {}) {
    createConfirmDialog({
      glass,
      title: "End this module balance task?",
      description: `The active module balancing process for ${task?.bcuSn || "this battery"} will stop.`,
      confirmLabel: "End task",
      cancelLabel: "Cancel",
      icon: createMaskedIcon(
        opaqueMaskURL("module-balance.svg"),
        "plants-device-action-icon"
      ),
      danger: true,
      onCancel: () => trigger?.focus?.({preventScroll: true}),
      onConfirm: () => void runEndTask(task, {trigger, detail}),
    });
  }

  function createHistoryRow(task) {
    const row = text("div", "module-balance-task-row wd-hover-fill");
    row.dataset.taskId = task.id;
    row.tabIndex = 0;
    row.setAttribute("role", "listitem");
    row.setAttribute("aria-haspopup", "dialog");
    row.setAttribute(
      "aria-label",
      `${task.bcuSn || "Module balance task"}, ${taskMode(task)}, ${taskBalanceTime(task)}, ${taskActive(task) ? "Ongoing" : "Finished"}`
    );
    const open = () => {
      historyState.listTask = task;
      historyState.detail = null;
      historyState.detailError = null;
      historyState.detailLoading = true;
      void loadHistoryDetail(task, {keepList: true});
    };
    row.addEventListener("click", event => {
      if (event.target.closest("button")) return;
      open();
    });
    row.addEventListener("keydown", event => {
      if (event.target !== row || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      open();
    });

    const modeCell = text(
      "div",
      "module-balance-task-cell module-balance-task-cell--mode"
    );
    modeCell.dataset.label = "Mode";
    const mode = text(
      "span",
      "module-balance-mode-pill",
      taskMode(task),
      "Caption1/Emphasized"
    );
    mode.dataset.mode = Number(task?.triggerMode) === 0 ? "automatic" : "manual";
    modeCell.append(mode);

    const bmsCell = text(
      "div",
      "module-balance-task-cell module-balance-task-cell--bms"
    );
    bmsCell.dataset.label = "BMS SN";
    const bmsSn = text(
      "span",
      "module-balance-task-sn",
      task.bcuSn || "--",
      "Footnote/Medium"
    );
    bmsSn.title = task.bcuSn || "--";
    bmsCell.append(bmsSn);

    const timeCell = text(
      "div",
      "module-balance-task-cell module-balance-task-cell--time"
    );
    timeCell.dataset.label = "Balance time";
    timeCell.append(text(
      "span",
      "module-balance-time-value",
      taskBalanceTime(task),
      "Footnote/Regular"
    ));

    const createdCell = text(
      "div",
      "module-balance-task-cell module-balance-task-cell--created"
    );
    createdCell.dataset.label = "Created";
    createdCell.append(historyTime(task.createTime, "module-balance-time-value"));

    const finalCell = text(
      "div",
      "module-balance-task-cell module-balance-task-cell--final"
    );
    if (taskActive(task)) {
      finalCell.dataset.label = "Actions";
      const rowActions = text("div", "module-balance-row-actions");
      if (access.canWrite) {
        const end = createStandardButton({
          label: "End",
          variant: "danger-solid",
          className: "module-balance-task-action",
        });
        modal.registerSurface(end, 18);
        end.disabled = endingTaskIds.has(task.id);
        end.addEventListener("click", event => {
          event.stopPropagation();
          openEndConfirmation(task, end);
        });
        rowActions.append(end);
      } else {
        rowActions.append(text(
          "span",
          "module-balance-readonly",
          "Read only",
          "Footnote/Regular"
        ));
      }
      finalCell.append(rowActions);
    } else {
      finalCell.dataset.label = "Ended";
      finalCell.append(historyTime(task.endTime, "module-balance-time-value"));
    }
    row.append(modeCell, bmsCell, timeCell, createdCell, finalCell);
    return row;
  }

  function createHistoryGroup(key, title, tasks) {
    const group = text(
      "section",
      `module-balance-section module-balance-section--${key}`
    );
    group.setAttribute("aria-label", title);
    const content = text("div", "module-balance-group-content");
    const contentId = `module-balance-plan-history-${key}-${Math.random().toString(36).slice(2)}`;
    content.id = contentId;
    const heading = text("button", "module-balance-group-header wd-control-state");
    heading.type = "button";
    heading.setAttribute("aria-controls", contentId);
    heading.setAttribute("aria-expanded", String(historyExpanded[key]));
    const disclosure = createIcon("disclosure");
    disclosure.classList.add("module-balance-disclosure-icon", "wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span", "module-balance-group-title", title, "Footnote/Emphasized"),
      text("span", "module-balance-group-count", String(tasks.length), "Footnote/Regular")
    );
    if (tasks.length) {
      const list = text("div", "module-balance-task-list");
      list.dataset.section = key;
      list.setAttribute("role", "list");
      list.setAttribute(
        "aria-label",
        `${title} battery module balancing tasks`
      );
      for (const task of tasks) list.append(createHistoryRow(task));
      content.append(list);
    } else {
      const empty = text("div", "module-balance-ongoing-empty");
      const mark = text("span", "module-balance-empty-mark");
      mark.append(createMaskedIcon(
        opaqueMaskURL("module-balance.svg"),
        "module-balance-empty-glyph"
      ));
      const copy = text("div", "module-balance-empty-copy");
      copy.append(
        text("h4", "module-balance-empty-title", "No active balancing jobs", "Footnote/Emphasized"),
        text(
          "p",
          "module-balance-empty-body",
          "Running automatic or manual module balance tasks will appear here.",
          "Footnote/Regular"
        )
      );
      empty.append(mark, copy);
      content.append(empty);
    }
    content.hidden = !historyExpanded[key];
    content.inert = !historyExpanded[key];
    historyDisclosureDisposers.push(bindDisclosure(heading, content));
    heading.addEventListener("click", () => {
      historyExpanded[key] = heading.getAttribute("aria-expanded") === "true";
    });
    group.append(heading, content);
    return group;
  }

  function createHistoryLoadingSection(title) {
    const section = text("section", "module-balance-section");
    const heading = text("div", "module-balance-group-header is-loading");
    const disclosure = createIcon("disclosure");
    disclosure.classList.add("module-balance-disclosure-icon", "wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span", "module-balance-group-title", title, "Footnote/Emphasized"),
      text("span", "module-balance-group-count", "Loading…", "Footnote/Regular")
    );
    const body = text("div", "module-balance-group-content");
    body.setAttribute("aria-hidden", "true");
    const skeleton = text("div", "module-balance-table-skeleton");
    skeleton.dataset.skeleton = "table";
    body.append(skeleton);
    section.append(heading, body);
    return section;
  }

  function renderHistoryLoading() {
    clearHistoryDisclosures();
    historySkeleton?.destroy();
    historyBody.replaceChildren();
    const host = text("div", "module-balance-plan-history-scroll-host");
    const viewport = text("div", "module-balance-plan-history-scroll");
    const content = text(
      "div",
      "module-balance-content module-balance-plan-history-list-content"
    );
    content.append(
      createHistoryLoadingSection("Ongoing"),
      createHistoryLoadingSection("Finished")
    );
    viewport.append(content);
    host.append(viewport);
    historyBody.append(host);
    historyFeedback = createScrollFeedback({
      host,
      viewport,
      content,
      railGutter: 4,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
      topFade: 24,
    });
    historySkeleton = mountSkeletons({root: historyBody, delay: 100});
    historyStatus.textContent = "Module balance task history is loading";
  }

  function renderHistoryList() {
    historySkeleton?.settle();
    historySkeleton = null;
    historyFeedback?.destroy();
    historyFeedback = null;
    clearHistoryDisclosures();
    historyBody.replaceChildren();
    if (access.canInspect === false || access.canRead === false) {
      historyStatus.textContent = "Read access required";
      historyBody.append(createHistoryState(
        "Access restricted",
        "Your account does not have permission to read module balance tasks for this battery."
      ));
      return;
    }
    if (historyState.loading && !historyState.items.length) {
      renderHistoryLoading();
      return;
    }
    if (historyState.error && !historyState.items.length) {
      historyStatus.textContent = "Module balance tasks unavailable";
      historyBody.append(createHistoryState(
        "Tasks unavailable",
        apiUserMessage(historyState.error),
        {retry: () => void loadHistory()}
      ));
      return;
    }
    if (!historyState.items.length) {
      historyStatus.textContent = "No module balance tasks";
      historyBody.append(createHistoryState(
        "No balance tasks",
        "Tasks created for this battery will appear here."
      ));
      return;
    }

    const ongoing = historyState.items.filter(taskActive);
    const finished = historyState.items.filter(task => !taskActive(task));
    historyStatus.textContent =
      `${ongoing.length} ongoing and ${finished.length} finished module balance tasks`;
    const host = text("div", "module-balance-plan-history-scroll-host");
    const viewport = text("div", "module-balance-plan-history-scroll");
    const content = text(
      "div",
      "module-balance-content module-balance-plan-history-list-content"
    );
    if (historyState.error) {
      const notice = text("div", "module-balance-notice");
      const message = text(
        "span",
        "module-balance-notice-message",
        "Tasks could not be refreshed. The previously loaded tasks are still shown.",
        "Footnote/Regular"
      );
      const retry = createStandardButton({
        label: "Retry",
        className: "module-balance-notice-action",
      });
      modal.registerSurface(retry, 18);
      retry.addEventListener("click", () => void loadHistory({preserve: true}));
      notice.append(message, retry);
      content.append(notice);
    }
    content.append(createHistoryGroup("ongoing", "Ongoing", ongoing));
    if (finished.length) {
      content.append(createHistoryGroup("finished", "Finished", finished));
    }
    viewport.append(content);
    host.append(viewport);
    historyBody.append(host);
    historyFeedback = createScrollFeedback({
      host,
      viewport,
      content,
      railGutter: 4,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
      topFade: 24,
    });
    requestAnimationFrame(() => {
      viewport.scrollTop = 0;
      historyFeedback?.sync();
    });
  }

  function renderHistoryDetail() {
    historySkeleton?.settle();
    historySkeleton = null;
    historyFeedback?.destroy();
    historyFeedback = null;
    const task = historyState.listTask;
    historyStatus.textContent =
      `${taskActive(task) ? "Ongoing" : "Finished"} module balance task details`;
    historyBody.replaceChildren();
    if (historyState.detailLoading && !historyState.detail) {
      const loading = text("div", "module-balance-plan-history-detail-loading");
      loading.dataset.skeleton = "text";
      historyBody.append(loading);
      historySkeleton = mountSkeletons({root: historyBody, delay: 100});
      return;
    }
    if (historyState.detailError) {
      historyBody.append(createHistoryState(
        "Task details unavailable",
        apiUserMessage(historyState.detailError),
        {retry: () => void loadHistoryDetail(task, {preserve: true})}
      ));
      return;
    }
    const detail = historyState.detail;
    if (!detail) return;

    const host = text("div", "module-balance-plan-history-scroll-host");
    const viewport = text("div", "module-balance-plan-history-scroll");
    const content = text("div", "module-balance-plan-history-detail");
    const overview = text("div", "module-balance-plan-history-overview");
    const metrics = [
      ["Mode", null],
      ["Balance time", taskBalanceTime(detail)],
      ["Status", null],
      ["Created", null],
      ["Ended", null],
      ["Operator", detail.operator || (Number(detail.triggerMode) === 0 ? "System" : "--")],
    ];
    for (const [label, value] of metrics) {
      const metric = text("div", "module-balance-plan-history-detail-metric");
      metric.append(
        text("span", "module-balance-plan-history-detail-label", label, "Caption1/Regular")
      );
      if (label === "Mode") {
        const mode = text(
          "span",
          "module-balance-mode-pill module-balance-plan-history-mode",
          taskMode(detail),
          "Caption1/Emphasized"
        );
        mode.dataset.mode = Number(detail?.triggerMode) === 0 ? "automatic" : "manual";
        metric.append(mode);
      } else if (label === "Status") {
        metric.append(createTaskStatus(detail));
      } else if (label === "Created" || label === "Ended") {
        metric.append(historyTime(
          label === "Created" ? detail.createTime : detail.endTime,
          "module-balance-plan-history-detail-value"
        ));
      } else {
        metric.append(text(
          "span",
          "module-balance-plan-history-detail-value",
          value,
          "Footnote/Medium"
        ));
      }
      overview.append(metric);
    }
    content.append(overview);

    const modulesPanel = text(
      "section",
      "module-balance-plan-history-modules wd-discussion-card"
    );
    const modulesHead = text("header", "module-balance-plan-history-modules-head");
    modulesHead.append(
      text("h4", "module-balance-plan-history-modules-title", "Balanced modules", "Footnote/Emphasized"),
      text(
        "span",
        "module-balance-plan-history-modules-count",
        `${detail.modules?.length || 0}`,
        "Caption1/Regular"
      )
    );
    modulesPanel.append(modulesHead);
    if (!detail.modules?.length) {
      modulesPanel.append(text(
        "p",
        "module-balance-plan-history-modules-empty",
        "No module details are available for this task.",
        "Footnote/Regular"
      ));
    } else {
      const table = text("table", "module-balance-plan-history-module-table");
      const headRow = text("tr");
      for (const [label, className] of [
        ["Module", "is-module"],
        ["BMU SN", "is-sn"],
        ["Voltage", "is-voltage"],
        ["State", "is-state"],
      ]) {
        headRow.append(text(
          "th",
          ["module-balance-plan-heading", className].join(" "),
          label,
          "Caption1/Regular"
        ));
      }
      const thead = text("thead");
      thead.append(headRow);
      const tbody = text("tbody");
      for (const [index, module] of detail.modules.entries()) {
        const row = text("tr", "module-balance-plan-row module-balance-plan-history-module-row");
        row.append(
          text(
            "td",
            "module-balance-plan-cell module-balance-plan-module",
            String(moduleIndex(module, index)).padStart(2, "0"),
            "Footnote/Medium"
          ),
          text(
            "td",
            "module-balance-plan-cell module-balance-plan-sn",
            module.bmuSn || "--",
            "Footnote/Regular"
          ),
          text(
            "td",
            "module-balance-plan-cell module-balance-plan-voltage",
            voltageText(module.voltage),
            "Footnote/Regular"
          ),
          text(
            "td",
            "module-balance-plan-cell module-balance-plan-history-module-state",
            module.isBalance ? "Balanced" : "Pending",
            "Footnote/Regular"
          )
        );
        row.lastElementChild.dataset.active = String(Boolean(module.isBalance));
        tbody.append(row);
      }
      table.append(thead, tbody);
      modulesPanel.append(table);
    }
    content.append(modulesPanel);
    viewport.append(content);
    host.append(viewport);
    historyBody.append(host);
    historyFeedback = createScrollFeedback({
      host,
      viewport,
      content,
      railGutter: 4,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
      topFade: 24,
    });
    requestAnimationFrame(() => historyFeedback?.sync());
  }

  function updateHistoryActions() {
    const detailOpen = Boolean(historyState.listTask) &&
      (historyState.detailLoading || historyState.detail || historyState.detailError);
    historyBack.hidden = !detailOpen;
    historyClose.hidden = detailOpen;
    historyEnd.hidden = !detailOpen ||
      !access.canWrite ||
      !taskActive(historyState.listTask);
    historyEnd.disabled = endingTaskIds.has(historyState.listTask?.id);
  }

  function returnToHistoryList() {
    historyDetailGeneration += 1;
    historyState.listTask = null;
    historyState.detail = null;
    historyState.detailLoading = false;
    historyState.detailError = null;
    if (activeView === "history") renderHistory();
  }

  function renderHistory() {
    updateHistoryActions();
    if (historyState.listTask) renderHistoryDetail();
    else renderHistoryList();
    requestAnimationFrame(() => {
      viewControl.setValue(activeView, {animate: false, notify: false});
    });
  }

  async function loadHistory({preserve = false} = {}) {
    if (historyState.loading || destroyed) return;
    if (access.canInspect === false || access.canRead === false) {
      historyState.loaded = true;
      renderHistory();
      return;
    }
    const generation = ++historyGeneration;
    historyState.loading = true;
    historyState.error = null;
    if (!preserve) historyState.loaded = false;
    renderHistory();
    try {
      if (!productSn) throw new Error("This battery has no product serial number.");
      const page = await repository.listTasks({
        sn: productSn,
        size: 100000,
      });
      if (destroyed || generation !== historyGeneration) return;
      historyState.items = [...(page?.items || [])];
      historyState.loaded = true;
    } catch (error) {
      if (destroyed || generation !== historyGeneration) return;
      historyState.error = error;
      if (!preserve) {
        historyState.items = [];
        historyState.loaded = false;
      }
    } finally {
      if (!destroyed && generation === historyGeneration) {
        historyState.loading = false;
        if (activeView === "history") renderHistory();
      }
    }
  }

  async function loadHistoryDetail(task, {preserve = false, keepList = false} = {}) {
    if (!task || destroyed) return;
    const generation = ++historyDetailGeneration;
    historyState.listTask = task;
    historyState.detailLoading = true;
    historyState.detailError = null;
    if (!preserve) historyState.detail = null;
    if (activeView === "history" && !keepList) renderHistory();
    try {
      const response = await repository.getTask(task.id);
      if (destroyed || generation !== historyDetailGeneration) return;
      if (!response) throw new Error("This module balance task is no longer available.");
      historyState.detail = {
        ...task,
        ...response,
        plantId: response.plantId || task.plantId,
        plantName: response.plantName || task.plantName,
        modules: response.modules || [],
      };
    } catch (error) {
      if (destroyed || generation !== historyDetailGeneration) return;
      historyState.detailError = error;
    } finally {
      if (!destroyed && generation === historyDetailGeneration) {
        historyState.detailLoading = false;
        if (activeView === "history") renderHistory();
      }
    }
  }

  function runEndTask(task, {trigger = null, detail = false} = {}) {
    if (!task?.id || endingTaskIds.has(task.id)) return Promise.resolve();
    endingTaskIds.add(task.id);
    trigger && (trigger.disabled = true);
    renderHistory();
    const operation = historyWriteQueue.enqueue(async () => {
      try {
        const ended = await repository.endTask(task.id);
        if (!ended) throw new Error("The module balance service rejected the request.");
        toast("Module balance task ended");
        if (
          detail &&
          historyState.listTask?.id === task.id
        ) {
          const current = {
            ...task,
            ...(historyState.detail || {}),
            status: "FINISHED",
            endTime: Date.now(),
          };
          historyState.listTask = current;
          historyState.detail = current;
        }
        await loadHistory({preserve: true});
        if (
          detail &&
          historyState.listTask?.id === task.id
        ) {
          await loadHistoryDetail(historyState.listTask, {preserve: true});
        }
        onTasksChanged?.();
      } catch {
        toast("Could not end module balance task");
      } finally {
        endingTaskIds.delete(task.id);
        if (activeView === "history") renderHistory();
      }
    });
    return operation;
  }

  function setView(next) {
    activeView = next === "history" ? "history" : "create";
    const showHistory = activeView === "history";
    createView.hidden = showHistory;
    historyView.hidden = !showHistory;
    if (showHistory) {
      renderHistory();
      if (!historyState.loaded && !historyState.loading) void loadHistory();
    }
    requestAnimationFrame(() => {
      if (activeView === "history") historyFeedback?.sync();
      else feedback?.sync();
    });
  }

  function buildPayload() {
    const hours = clampHours(timeInput.value);
    return clusters
      .map((cluster, clusterIndex) => {
        const selected = selection.get(clusterIndex) || new Set();
        if (!selected.size) return null;
        return {
          bcuSn: cluster.bcuSn,
          planType: 0,
          activeBalanceSaveEvent: {
            activeBalanceDataList: cluster.modules.map((_, index) =>
              selected.has(index) ? 1 : 0
            ),
            activeBalanceHourList: cluster.modules.map((_, index) =>
              selected.has(index) ? hours : 0
            ),
          },
        };
      })
      .filter(Boolean);
  }

  async function submit() {
    if (!access.canWrite || loading || submitting) return;
    const payload = buildPayload();
    if (!payload.length) {
      showValidationError("Select at least one module before creating the plan.");
      cardBody.querySelector('input[type="checkbox"]')?.focus({preventScroll: true});
      return;
    }
    submitting = true;
    setSelectionDisabled(true);
    showError("");
    showValidationError("");
    timeInput.disabled = true;
    cancel.disabled = true;
    create.disabled = true;
    create.setAttribute("aria-busy", "true");
    setControlLabel(create, "Starting…");
    try {
      const created = await repository.createManualPlan(payload, {device, plant});
      if (!created) throw new Error("The module balance service rejected the request.");
      toast("Module balance plan created");
      submitting = false;
      hasUnsavedSelection = false;
      modal.close();
      onCreated?.({payload, device, plant});
      onTasksChanged?.();
    } catch (submitError) {
      showError(apiUserMessage(submitError));
      toast("Could not create module balance plan");
      submitting = false;
      setSelectionDisabled(false);
      timeInput.disabled = false;
      cancel.disabled = false;
      create.disabled = false;
      create.removeAttribute("aria-busy");
      setControlLabel(create, "Start balancing");
      updateSummary();
    }
  }

  timeInput.addEventListener("change", () => {
    timeInput.value = String(clampHours(timeInput.value));
    hasUnsavedSelection = true;
  });
  timeInput.addEventListener("input", () => {
    hasUnsavedSelection = true;
    showError("");
    showValidationError("");
  });
  cancel.addEventListener("click", () => modal.close());
  create.addEventListener("click", () => void submit());
  historyBack.addEventListener("click", () => returnToHistoryList());
  historyClose.addEventListener("click", () => modal.close());
  historyEnd.addEventListener("click", () => {
    const task = historyState.listTask;
    if (task) openEndConfirmation(task, historyEnd, {detail: true});
  });

  if (access.canRead === false) {
    renderClusters();
  } else {
    void loadModules();
  }
  return modal;
}
