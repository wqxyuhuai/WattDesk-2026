import {createTextElement as text} from "../../foundations/dom.js";
import {createPageHeader} from "../../components/page-header.js";
import {createStandardButton} from "../../components/controls.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {
  SETTINGS_ICON_FILES,
  assetURL,
  createIcon,
  createMaskedIcon,
  opaqueMaskURL,
} from "../../components/icons.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {mountSkeletons} from "../../components/skeleton.js";
import {createTimeLabel} from "../../components/time-label.js";
import {createSerialQueue} from "../../foundations/serial-queue.js";

const AUTO_REFRESH_INTERVAL = 30_000;
const DETAIL_REFRESH_INTERVAL = 10_000;

function taskName(task) {
  return task?.bcuSn || task?.plantName || "Module balance task";
}

function isActive(task) {
  return task?.status === "ACTIVE";
}

function modeLabel(task) {
  return Number(task?.triggerMode) === 0 ? "Automatic" : "Manual";
}

function balanceTimeText(task) {
  const hours = Number(task?.balanceTime);
  if (!Number.isFinite(hours)) return "--";
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

function createModePill(task) {
  const pill = text("span", "module-balance-mode-pill", modeLabel(task), "Caption1/Emphasized");
  pill.dataset.mode = Number(task?.triggerMode) === 0 ? "automatic" : "manual";
  return pill;
}

function createPlantButton(task, onOpenPlant) {
  if (!task?.plantId) {
    return text("span", "module-balance-plant-name", task?.plantName || "?", "Footnote/Regular");
  }
  const button = text(
    "button",
    "module-balance-plant-link wd-control-state",
    task.plantName || "?",
    "Footnote/Regular"
  );
  button.type = "button";
  button.title = `Open ${task.plantName || "plant"}`;
  button.addEventListener("click", event => {
    event.stopPropagation();
    onOpenPlant(task.plantId);
  });
  return button;
}

export function createModuleBalancePage({
  glass,
  repository,
  toast = () => {},
  onOpenPlant = () => {},
  resolveTaskTimeZone = null,
  onClearFilter = () => {},
}) {
  const element = text("section", "module-balance-view");
  element.id = "module-balance-view";
  const inner = text("div", "module-balance-inner");
  const header = createPageHeader({
    breadcrumb: [{label: "Module balance", current: true}],
    className: "module-balance-header",
  });
  const notice = text("div", "module-balance-notice");
  notice.hidden = true;
  notice.setAttribute("role", "alert");
  const filterBar = text("div", "module-balance-filter");
  filterBar.hidden = true;
  const filterLabel = text("span", "module-balance-filter-label");
  const clearFilterButton = createStandardButton({
    label: "Show all",
    className: "module-balance-filter-clear",
  });
  filterBar.append(filterLabel, clearFilterButton);
  const scrollHost = text("div", "module-balance-scroll-host");
  const viewport = text("div", "module-balance-scroll");
  const content = text("div", "module-balance-content");
  viewport.append(content);
  scrollHost.append(viewport);
  inner.append(header.element, notice, filterBar, scrollHost);
  element.append(inner);

  const pageScroll = createScrollFeedback({
    host: scrollHost,
    viewport,
    content,
    visibility: "always",
    preserveBottomOnShrink: true,
    bottomInset: 10,
  });
  const pageButtons = new Set();
  const disclosureDisposers = [];
  const sectionExpanded = {ongoing: true, finished: true};
  const queuedTaskIds = new Set();
  const noticeMessage = text("span", "module-balance-notice-message");
  const reconnectButton = createStandardButton({
    label: "Reconnect",
    className: "module-balance-notice-action",
  });
  reconnectButton.hidden = true;
  reconnectButton.addEventListener("click", () => void reconnect());
  notice.replaceChildren(noticeMessage, reconnectButton);
  glass?.addSurface({host: reconnectButton, radius: 18});
  let loaded = false;
  let loading = false;
  let visible = false;
  let destroyed = false;
  let pendingScrollTop = 0;
  let lastLoadedAt = 0;
  let skeletonSession = null;
  let activeDetail = null;
  const writeQueue = createSerialQueue();
  let refreshTimer = 0;
  let loadGeneration = 0;
  const timeZoneRequests = new Map();
  const state = {
    ongoing: [],
    finished: [],
    access: {canOpen: false, canRead: false, canWrite: false},
    fallback: false,
    error: null,
    sn: "",
    timeZones: new Map(),
  };

  function addPageButton(button) {
    pageButtons.add(button);
    glass?.addSurface({host: button, radius: 18});
    return button;
  }

  glass?.addSurface({host: clearFilterButton, radius: 18});
  clearFilterButton.addEventListener("click", () => {
    state.sn = "";
    loaded = false;
    lastLoadedAt = 0;
    filterBar.hidden = true;
    onClearFilter();
    void loadInitial();
  });

  function clearPageButtons() {
    for (const button of pageButtons) glass?.removeSurface(button);
    pageButtons.clear();
  }

  function clearDisclosures() {
    for (const dispose of disclosureDisposers.splice(0)) dispose();
  }

  function clearNotice() {
    notice.hidden = true;
    noticeMessage.textContent = "";
    reconnectButton.hidden = true;
  }

  function showNotice(message, {reconnect = false} = {}) {
    noticeMessage.textContent = message;
    reconnectButton.hidden = !reconnect;
    notice.hidden = false;
  }

  function syncFilterBar() {
    filterBar.hidden = !state.sn;
    filterLabel.textContent = state.sn ? `Battery tasks · ${state.sn}` : "";
  }

  function taskTimeZone(task) {
    const plantId = String(task?.plantId || "");
    return plantId ? state.timeZones.get(plantId) || null : null;
  }

  function createTaskTimeLabel(task, value, options = {}) {
    if (!value) {
      return text("span", options.className || "", "--", options.typeStyle);
    }
    const timeZone = taskTimeZone(task);
    if (task?.plantId && resolveTaskTimeZone && !timeZone) {
      return text("span", options.className || "", "--", options.typeStyle);
    }
    return createTimeLabel(value, {...options, timeZone: timeZone || undefined});
  }

  async function hydrateTaskTimeZones(tasks) {
    if (!resolveTaskTimeZone) return;
    const plantIds = [...new Set(
      tasks.map(task => String(task?.plantId || "")).filter(Boolean)
    )].filter(plantId => !state.timeZones.has(plantId));
    const queue = [...plantIds];
    const workers = Array.from({length: Math.min(6, queue.length)}, async () => {
      while (queue.length) {
        const plantId = queue.shift();
        let request = timeZoneRequests.get(plantId);
        if (!request) {
          request = Promise.resolve(resolveTaskTimeZone(plantId))
            .then(timeZone => {
              if (timeZone) state.timeZones.set(plantId, timeZone);
            })
            .catch(() => {})
            .finally(() => timeZoneRequests.delete(plantId));
          timeZoneRequests.set(plantId, request);
        }
        await request;
      }
    });
    await Promise.all(workers);
  }

  function clearAutoRefresh() {
    if (!refreshTimer) return;
    clearTimeout(refreshTimer);
    refreshTimer = 0;
  }

  function scheduleAutoRefresh() {
    clearAutoRefresh();
    if (
      !visible ||
      destroyed ||
      loading ||
      state.fallback ||
      !state.ongoing.length ||
      document.hidden
    ) return;
    refreshTimer = setTimeout(async () => {
      refreshTimer = 0;
      const focusInList = content.contains(document.activeElement);
      const modalOpen = Boolean(document.querySelector(
        "body > .wd-modal-fullscreen:not([data-closing])"
      ));
      if (visible && !document.hidden && !activeDetail && !focusInList && !modalOpen) {
        try {
          await refreshData({silent: true, notify: false});
        } catch {}
      }
      scheduleAutoRefresh();
    }, AUTO_REFRESH_INTERVAL);
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      clearAutoRefresh();
      return;
    }
    if (!visible || !loaded) return;
    if (Date.now() - lastLoadedAt >= AUTO_REFRESH_INTERVAL) {
      void refreshData({silent: true, notify: false}).catch(() => {});
    }
    scheduleAutoRefresh();
    scheduleDetailRefresh(activeDetail);
  }

  document.addEventListener("visibilitychange", handleVisibilityChange);

  function createLoadingSection(label) {
    const section = text("section", "module-balance-section");
    const heading = text("div", "module-balance-group-header is-loading");
    const disclosure = createIcon("disclosure");
    disclosure.classList.add("module-balance-disclosure-icon", "wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span", "module-balance-group-title", label, "Footnote/Emphasized"),
      text("span", "module-balance-group-count", "Loading…", "Footnote/Regular")
    );
    const skeleton = text("div", "module-balance-table-skeleton");
    skeleton.dataset.skeleton = "table";
    const body = text("div", "module-balance-group-content");
    body.setAttribute("aria-hidden", "true");
    body.append(skeleton);
    section.append(heading, body);
    return section;
  }

  function renderLoading() {
    clearPageButtons();
    content.replaceChildren(
      createLoadingSection("Ongoing"),
      createLoadingSection("Finished")
    );
    skeletonSession?.destroy();
    skeletonSession = mountSkeletons({root: element});
  }

  function renderState({title, description, retry = null}) {
    clearPageButtons();
    const stateNode = text("div", "module-balance-state");
    const icon = createMaskedIcon(
      opaqueMaskURL("module-balance.svg"),
      "module-balance-state-icon"
    );
    stateNode.append(
      icon,
      text("h2", "module-balance-state-title", title, "Headline/Regular"),
      text("p", "module-balance-state-copy", description, "Footnote/Regular")
    );
    if (retry) {
      const button = addPageButton(createStandardButton({label: "Retry"}));
      button.classList.add("module-balance-state-action");
      button.addEventListener("click", retry);
      stateNode.append(button);
    }
    content.replaceChildren(stateNode);
  }

  function renderError(error) {
    const message = error?.message || "The module balance tasks could not be loaded.";
    renderState({
      title: "Module balance tasks unavailable",
      description: `${message} Check the connection and try again.`,
      retry: () => loadInitial(),
    });
  }

  function createListAction(task) {
    const actions = text("div", "module-balance-row-actions");
    if (!state.access.canWrite) {
      actions.append(text("span", "module-balance-readonly", "Read only", "Footnote/Regular"));
      return actions;
    }
    const button = addPageButton(createStandardButton({
      label: "End",
      variant: "danger-solid",
      className: "module-balance-task-action",
    }));
    button.dataset.planAction = "END";
    button.addEventListener("click", event => {
      event.stopPropagation();
      openEndConfirmation(task, button);
    });
    actions.append(button);
    return actions;
  }

  function createTaskCell(label, className = "") {
    const cell = text(
      "div",
      ["module-balance-task-cell", className].filter(Boolean).join(" ")
    );
    cell.dataset.label = label;
    return cell;
  }

  function bindTaskSurface(node, task) {
    node.dataset.taskId = task.id;
    node.tabIndex = 0;
    node.setAttribute("role", "listitem");
    node.setAttribute("aria-haspopup", "dialog");
    node.setAttribute(
      "aria-label",
      `${taskName(task)}, ${modeLabel(task)}, ${balanceTimeText(task)}, ${task.plantName}, ${isActive(task) ? "Active" : "Finished"}`
    );
    node.addEventListener("click", event => {
      if (event.target.closest("button")) return;
      openTask(task);
    });
    node.addEventListener("keydown", event => {
      if (event.target !== node || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      openTask(task);
    });
  }

  function createTaskRow(task, {ongoing}) {
    const row = text("div", "module-balance-task-row wd-hover-fill");
    bindTaskSurface(row, task);

    const modeCell = createTaskCell("Mode", "module-balance-task-cell--mode");
    modeCell.append(createModePill(task));

    const bmsCell = createTaskCell("BMS SN", "module-balance-task-cell--bms");
    const bmsSn = text(
      "span",
      "module-balance-task-sn",
      task.bcuSn || "--",
      "Footnote/Medium"
    );
    bmsSn.title = task.bcuSn || "--";
    bmsCell.append(bmsSn);

    const timeCell = createTaskCell("Balance time", "module-balance-task-cell--time");
    timeCell.append(
      text("span", "module-balance-time-value", balanceTimeText(task), "Footnote/Regular")
    );

    const plantCell = createTaskCell("Plant", "module-balance-task-cell--plant");
    plantCell.append(createPlantButton(task, onOpenPlant));

    const createdCell = createTaskCell("Created", "module-balance-task-cell--created");
    createdCell.append(task.createTime
      ? createTaskTimeLabel(task, task.createTime, {
        typeStyle: "Footnote/Regular",
        className: "module-balance-time-value",
      })
      : text("span", "module-balance-time-value", "--", "Footnote/Regular"));

    const finalCell = createTaskCell(
      ongoing ? "Actions" : "Ended",
      "module-balance-task-cell--final"
    );
    if (ongoing) {
      finalCell.append(createListAction(task));
    } else {
      finalCell.append(task.endTime
        ? createTaskTimeLabel(task, task.endTime, {
          typeStyle: "Footnote/Regular",
          className: "module-balance-time-value",
        })
        : text("span", "module-balance-time-value", "--", "Footnote/Regular"));
    }

    row.append(modeCell, bmsCell, timeCell, plantCell, createdCell, finalCell);
    return row;
  }

  function createTaskList(items, {ongoing}) {
    const list = text("div", "module-balance-task-list");
    list.dataset.section = ongoing ? "ongoing" : "finished";
    list.setAttribute("role", "list");
    list.setAttribute(
      "aria-label",
      `${ongoing ? "Ongoing" : "Finished"} battery module balancing tasks`
    );
    for (const task of items) list.append(createTaskRow(task, {ongoing}));
    return list;
  }

  function createCollapsibleSection(key, title, count, sectionContent) {
    const section = text(
      "section",
      `module-balance-section module-balance-section--${key}`
    );
    section.setAttribute("aria-label", title);
    const contentId = `module-balance-${key}-content-${Math.random().toString(36).slice(2)}`;
    const heading = text("button", "module-balance-group-header wd-control-state");
    heading.type = "button";
    heading.setAttribute("aria-controls", contentId);
    heading.setAttribute("aria-expanded", String(sectionExpanded[key]));
    const disclosure = createIcon("disclosure");
    disclosure.classList.add("module-balance-disclosure-icon", "wd-disclosure-icon");
    heading.append(
      disclosure,
      text("span", "module-balance-group-title", title, "Footnote/Emphasized"),
      text("span", "module-balance-group-count", String(count), "Footnote/Regular")
    );
    sectionContent.classList.add("module-balance-group-content");
    sectionContent.id = contentId;
    sectionContent.hidden = !sectionExpanded[key];
    sectionContent.inert = !sectionExpanded[key];
    disclosureDisposers.push(bindDisclosure(heading, sectionContent));
    heading.addEventListener("click", () => {
      sectionExpanded[key] = heading.getAttribute("aria-expanded") === "true";
    });
    section.append(heading, sectionContent);
    return section;
  }

  function createOngoingSection() {
    let sectionContent;
    if (state.ongoing.length) {
      sectionContent = createTaskList(state.ongoing, {ongoing: true});
    } else {
      const empty = text("div", "module-balance-ongoing-empty");
      const mark = text("span", "module-balance-empty-mark");
      mark.append(createMaskedIcon(
        opaqueMaskURL("module-balance.svg"),
        "module-balance-empty-glyph"
      ));
      const copy = text("div", "module-balance-empty-copy");
      copy.append(
        text("h3", "module-balance-empty-title", "No active balancing jobs", "Footnote/Emphasized"),
        text(
          "p",
          "module-balance-empty-body",
          "Running automatic or manual module balance tasks will appear here.",
          "Footnote/Regular"
        )
      );
      empty.append(mark, copy);
      sectionContent = empty;
    }
    return createCollapsibleSection(
      "ongoing",
      "Ongoing",
      state.ongoing.length,
      sectionContent
    );
  }

  function createFinishedSection() {
    return createCollapsibleSection(
      "finished",
      "Finished",
      state.finished.length,
      createTaskList(state.finished, {ongoing: false})
    );
  }

  function renderData() {
    clearPageButtons();
    clearDisclosures();
    syncFilterBar();
    const currentScrollTop = viewport.scrollTop;
    if (!state.access.canRead) {
      renderState({
        title: "Access restricted",
        description: "Your account can open this page but does not have permission to read battery module balance tasks.",
      });
      clearAutoRefresh();
      return;
    }
    content.replaceChildren(createOngoingSection());
    if (state.finished.length) content.append(createFinishedSection());
    requestAnimationFrame(() => {
      viewport.scrollTop = pendingScrollTop || currentScrollTop;
      pendingScrollTop = 0;
      pageScroll.sync();
    });
    scheduleAutoRefresh();
  }

  async function fetchData({allowFallback = false} = {}) {
    const page = await repository.listTasks({
      size: 100000,
      sn: state.sn,
      allowFallback,
    });
    const tasks = [...(page?.items || [])];
    await hydrateTaskTimeZones(tasks);
    state.ongoing = tasks.filter(isActive);
    state.finished = tasks.filter(task => !isActive(task));
    state.fallback = Boolean(page?.fallback);
    return page;
  }

  async function loadInitial() {
    if (loading || destroyed) return;
    const generation = ++loadGeneration;
    loading = true;
    state.error = null;
    renderLoading();
    try {
      let access;
      try {
        access = await repository.getAccess();
      } catch (error) {
        if (generation !== loadGeneration || destroyed) return;
        state.access = {canOpen: false, canRead: false, canWrite: false};
        state.error = error;
        loaded = false;
        lastLoadedAt = 0;
        renderState({
          title: "Module balance access unavailable",
          description: "Your permissions could not be verified. Check the connection and try again.",
          retry: () => loadInitial(),
        });
        return;
      }
      if (generation !== loadGeneration || destroyed) return;
      const pageAllowed = access.canOpen ?? access.canRead;
      state.access = {...access, canRead: Boolean(pageAllowed)};
      if (!pageAllowed) {
        loaded = true;
        lastLoadedAt = Date.now();
        renderData();
        return;
      }
      const page = await fetchData({allowFallback: true});
      if (generation !== loadGeneration || destroyed) return;
      state.access = state.fallback
        ? {...access, canWrite: false}
        : access;
      if (page?.fallback) {
        showNotice(
          "The test API is unavailable. Showing local sample module tasks; actions are disabled.",
          {reconnect: true}
        );
      } else {
        clearNotice();
      }
      loaded = true;
      lastLoadedAt = Date.now();
      renderData();
    } catch (error) {
      if (generation !== loadGeneration || destroyed) return;
      state.error = error;
      renderError(error);
    } finally {
      if (generation === loadGeneration) {
        loading = false;
        skeletonSession?.settle();
        skeletonSession = null;
      }
    }
  }

  async function refreshData({silent = true, notify = true} = {}) {
    if (loading) return;
    const generation = loadGeneration;
    loading = true;
    try {
      await fetchData();
      if (generation !== loadGeneration || destroyed) return;
      lastLoadedAt = Date.now();
      renderData();
    } catch (error) {
      if (generation !== loadGeneration || destroyed) return;
      state.error = error;
      if (silent && loaded) {
        if (notify) {
          showNotice(
            "Module balance tasks could not be refreshed. The previous list is still shown.",
            {reconnect: true}
          );
          toast("Could not refresh module balance tasks");
        }
      } else {
        renderError(error);
      }
      throw error;
    } finally {
      if (generation === loadGeneration) loading = false;
    }
  }

  async function reconnect() {
    if (loading || destroyed) return;
    const generation = loadGeneration;
    loading = true;
    setButtonBusy(reconnectButton, true, "Reconnecting…");
    try {
      const access = await repository.getAccess();
      if (generation !== loadGeneration || destroyed) return;
      const pageAllowed = access.canOpen ?? access.canRead;
      state.access = {...access, canRead: Boolean(pageAllowed)};
      if (pageAllowed) await fetchData();
      if (generation !== loadGeneration || destroyed) return;
      loaded = true;
      lastLoadedAt = Date.now();
      renderData();
      clearNotice();
      toast("Reconnected to module balance data");
    } catch {
      if (generation !== loadGeneration || destroyed) return;
      showNotice(
        "The test API is still unavailable. Local samples remain visible and actions stay disabled.",
        {reconnect: true}
      );
      toast("Could not reconnect to module balance data");
    } finally {
      if (generation === loadGeneration) {
        loading = false;
        setButtonBusy(reconnectButton, false);
      }
    }
  }

  function createMetric(label, valueNode) {
    const metric = text("div", "module-balance-detail-metric");
    metric.append(
      text("span", "module-balance-detail-label", label, "Caption1/Regular"),
      valueNode
    );
    return metric;
  }

  function createPlantMetric(detail) {
    return createPlantButton({
      plantId: detail.data?.plantId || detail.task.plantId,
      plantName: detail.data?.plantName || detail.task.plantName,
    }, onOpenPlant);
  }

  function mergeDetailWithTask(task, data) {
    const keep = (next, previous) =>
      next !== null && next !== undefined && next !== "" && next !== "?"
        ? next
        : previous;
    return {
      ...task,
      ...data,
      id: task.id,
      bcuSn: keep(data.bcuSn, task.bcuSn),
      plantId: keep(data.plantId, task.plantId),
      plantName: keep(data.plantName, task.plantName),
      triggerMode: data.triggerMode ?? task.triggerMode,
      balanceTime: data.balanceTime ?? task.balanceTime,
      planStatus: data.planStatus ?? task.planStatus,
      status: data.planStatus === null ? task.status : data.status,
      createTime: data.createTime ?? task.createTime,
      endTime: data.endTime ?? task.endTime,
      operator: keep(data.operator, task.operator),
    };
  }

  function renderDetailActions(detail, data) {
    detail.root.querySelector(":scope > .module-balance-detail-actions")?.remove();
    const actions = text("div", "wd-dialog-actions module-balance-detail-actions");
    if (isActive(data) && state.access.canWrite) {
      const end = createStandardButton({
        label: "End task",
        variant: "danger-solid",
        className: "module-balance-detail-action",
      });
      detail.buttons.push(end);
      detail.modal.registerSurface(end, 18);
      end.addEventListener("click", () => {
        openEndConfirmation(
          {...detail.task, ...data, id: detail.task.id},
          end,
          {detail}
        );
      });
      actions.append(end);
    } else {
      const close = createStandardButton({label: "Close"});
      detail.buttons.push(close);
      detail.modal.registerSurface(close, 18);
      close.addEventListener("click", () => detail.modal.close());
      actions.append(close);
    }
    detail.root.append(actions);
  }

  function createModulePanel(detail, data) {
    const panel = text("section", "module-balance-panel wd-discussion-card");
    const balanced = data.modules.filter(item => item.isBalance).length;
    const total = data.modules.length;
    const legendVerb = isActive(data) ? "Balancing" : "Balanced";
    const head = text("header", "module-balance-panel-head");
    const voltageAnchor = text(
      "span",
      "module-balance-voltage-anchor",
      "3.330 V",
      "Caption1/Regular"
    );
    voltageAnchor.setAttribute("aria-hidden", "true");
    const legend = text("div", "module-balance-module-legend");
    const progress = text("span", "module-balance-module-progress");
    const progressTrack = text("span", "module-balance-module-progress-track");
    const progressFill = text("span", "module-balance-module-progress-fill");
    const percent = total ? Math.round(balanced / total * 100) : 0;
    progressFill.style.width = `${percent}%`;
    progressTrack.append(progressFill);
    progress.append(progressTrack);
    progress.setAttribute("role", "progressbar");
    progress.setAttribute(
      "aria-label",
      `Modules ${legendVerb.toLowerCase()}: ${balanced} of ${total}`
    );
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", String(total));
    progress.setAttribute("aria-valuenow", String(balanced));
    legend.append(
      text(
        "span",
        "module-balance-legend-label",
        `${legendVerb} ${balanced}/${total}`,
        "Caption1/Regular"
      ),
      progress
    );
    head.append(
      text("h2", "module-balance-panel-title", "Modules", "Footnote/Emphasized")
    );
    if (data.modules.length) head.append(voltageAnchor, legend);

    const panelBody = text("div", "module-balance-panel-body");
    if (!data.modules.length) {
      panel.classList.add("is-empty");
      panelBody.classList.add("is-empty");
      panelBody.append(text(
        "p",
        "module-balance-panel-empty",
        "No module data is available for this task.",
        "Footnote/Regular"
      ));
      panel.append(head, panelBody);
      return panel;
    }
    const host = text("div", "module-balance-panel-scroll-host");
    const moduleViewport = text("div", "module-balance-module-scroll");
    const list = text("div", "module-balance-module-list");
    list.setAttribute("role", "list");
    const groupHead = text("div", "module-balance-module-group-head");
    groupHead.append(
      text("span", "module-balance-module-group-title", "BMS 01", "Caption1/Emphasized"),
      text(
        "span",
        "module-balance-module-group-sn",
        data.bcuSn || detail.task.bcuSn || "--",
        "Caption1/Regular"
      )
    );
    list.append(groupHead);
    for (const module of data.modules) {
      const row = text("div", "module-balance-module-row");
      row.setAttribute("role", "listitem");
      const stateNode = text("span", "module-balance-module-state");
      stateNode.dataset.active = String(module.isBalance);
      const stateGlyph = module.isBalance
        ? createMaskedIcon(
          assetURL(SETTINGS_ICON_FILES.selectedCheck),
          "module-balance-module-state-icon"
        )
        : text("span", "module-balance-module-state-empty");
      stateNode.append(
        stateGlyph,
        text(
          "span",
          "module-balance-module-state-label",
          module.isBalance ? "Balancing" : "Idle",
          "Caption1/Regular"
        )
      );
      const identity = text("div", "module-balance-module-identity");
      identity.append(
        text(
          "span",
          "module-balance-module-index",
          String(module.bmuIndex ?? 0).padStart(2, "0"),
          "Caption1/Emphasized"
        ),
        text(
          "span",
          "module-balance-module-sn",
          module.bmuSn || "--",
          "Caption1/Regular"
        )
      );
      const voltage = text(
        "span",
        "module-balance-module-voltage",
        Number.isFinite(module.voltage) ? `${module.voltage.toFixed(3)} V` : "--",
        "Caption1/Regular"
      );
      row.append(identity, voltage, stateNode);
      list.append(row);
    }
    moduleViewport.append(list);
    host.append(moduleViewport);
    panelBody.append(host);
    panel.append(head, panelBody);
    detail.innerFeedbacks.push(createScrollFeedback({
      host,
      viewport: moduleViewport,
      content: list,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
    }));
    return panel;
  }

  function alignModuleLegend(panel) {
    const legend = panel?.querySelector(".module-balance-module-legend");
    const label = panel?.querySelector(".module-balance-legend-label");
    const voltage = panel?.querySelector(".module-balance-module-voltage") ||
      panel?.querySelector(".module-balance-voltage-anchor");
    if (!legend || !label || !voltage) return;
    legend.style.transform = "none";
    const voltageRange = document.createRange();
    voltageRange.selectNodeContents(voltage);
    const voltageText = voltageRange.getBoundingClientRect();
    const labelRange = document.createRange();
    labelRange.selectNodeContents(label);
    const labelText = labelRange.getBoundingClientRect();
    if (!voltageText.width || !labelText.width) return;
    legend.style.transform = `translateX(${voltageText.left - labelText.left}px)`;
  }

  function renderDetail(detail, data) {
    for (const feedback of detail.innerFeedbacks) feedback.destroy();
    detail.innerFeedbacks = [];
    detail.alignmentObserver?.disconnect();
    detail.alignmentObserver = null;
    detail.root.querySelector(":scope > .module-balance-detail-actions")?.remove();
    const previousScroll = detail.body.querySelector(".module-balance-module-scroll")?.scrollTop || 0;
    detail.body.replaceChildren();

    const overview = text("div", "module-balance-detail-overview");
    overview.append(
      createMetric(
        "Mode",
        createModePill(data)
      ),
      createMetric(
        "Balance time",
        text("span", "module-balance-detail-value", balanceTimeText(data), "Footnote/Medium")
      ),
      createMetric("Plant", createPlantMetric(detail)),
      createMetric(
        "Created",
        data.createTime
          ? createTaskTimeLabel(detail.task, data.createTime, {
            typeStyle: "Footnote/Regular",
            className: "module-balance-detail-value",
          })
          : text("span", "module-balance-detail-value", "--", "Footnote/Regular")
      ),
      createMetric(
        "Ended",
        data.endTime
          ? createTaskTimeLabel(detail.task, data.endTime, {
            typeStyle: "Footnote/Regular",
            className: "module-balance-detail-value",
          })
          : text("span", "module-balance-detail-value", "--", "Footnote/Regular")
      ),
      createMetric(
        "Operator",
        text(
          "span",
          "module-balance-detail-value",
          data.operator || (Number(data.triggerMode) === 0 ? "System" : "--"),
          "Footnote/Regular"
        )
      )
    );
    const modulePanel = createModulePanel(detail, data);
    detail.body.append(overview, modulePanel);
    renderDetailActions(detail, data);
    alignModuleLegend(modulePanel);
    if (typeof ResizeObserver === "function") {
      detail.alignmentObserver = new ResizeObserver(() => alignModuleLegend(modulePanel));
      detail.alignmentObserver.observe(modulePanel);
    }

    requestAnimationFrame(() => {
      alignModuleLegend(modulePanel);
      const moduleScroll = detail.body.querySelector(".module-balance-module-scroll");
      if (moduleScroll) moduleScroll.scrollTop = previousScroll;
      for (const feedback of detail.innerFeedbacks) feedback.sync();
      detail.feedback?.sync();
    });
  }

  function detailLoadingNode(detail) {
    detail.body.replaceChildren();
    const loading = text("div", "module-balance-detail-loading");
    const summary = text("div", "module-balance-detail-loading-summary");
    summary.dataset.skeleton = "text";
    const panel = text("div", "module-balance-detail-loading-panel");
    panel.dataset.skeleton = "table";
    loading.append(summary, panel);
    detail.body.append(loading);
    detail.skeletons?.destroy();
    detail.skeletons = mountSkeletons({root: detail.body, delay: 100});
  }

  function renderDetailState(detail, {loading = false, error = null} = {}) {
    detail.skeletons?.settle();
    detail.skeletons = null;
    detail.root.querySelector(":scope > .module-balance-detail-actions")?.remove();
    if (loading) {
      detailLoadingNode(detail);
      return;
    }
    if (error) {
      detail.body.replaceChildren();
      const stateNode = text("div", "module-balance-state module-balance-detail-state");
      stateNode.append(
        text("h2", "module-balance-state-title", "Task details unavailable", "Headline/Regular"),
        text(
          "p",
          "module-balance-state-copy",
          `${error.message || "The task details could not be loaded."} Try again.`,
          "Footnote/Regular"
        )
      );
      const retry = createStandardButton({label: "Retry"});
      detail.buttons.push(retry);
      detail.modal.registerSurface(retry, 18);
      retry.addEventListener("click", () => loadDetail(detail));
      stateNode.append(retry);
      detail.body.append(stateNode);
      return;
    }
    if (detail.data) renderDetail(detail, detail.data);
  }

  function clearDetailRefresh(detail) {
    if (!detail?.refreshTimer) return;
    clearTimeout(detail.refreshTimer);
    detail.refreshTimer = 0;
  }

  function scheduleDetailRefresh(detail) {
    clearDetailRefresh(detail);
    if (
      !detail ||
      activeDetail !== detail ||
      !isActive(detail.data) ||
      !detail.modal?.dialog?.isConnected ||
      document.hidden
    ) return;
    detail.refreshTimer = setTimeout(async () => {
      detail.refreshTimer = 0;
      const focusInDetail = detail.root.contains(document.activeElement);
      const topModal = [...document.querySelectorAll(
        "body > .wd-modal-fullscreen:not([data-closing])"
      )].at(-1);
      const detailIsTop = topModal === detail.modal?.layer;
      if (
        activeDetail === detail &&
        !document.hidden &&
        !focusInDetail &&
        detailIsTop
      ) {
        await loadDetail(detail, {silent: true});
      }
      scheduleDetailRefresh(detail);
    }, DETAIL_REFRESH_INTERVAL);
  }

  async function loadDetail(detail, {silent = false} = {}) {
    if (!detail || detail.refreshing) return;
    const hadData = Boolean(detail.data);
    detail.refreshing = true;
    if (!hadData) renderDetailState(detail, {loading: true});
    try {
      const data = await repository.getTask(detail.task.id, {
        allowFallback: state.fallback,
      });
      if (!data) throw new Error("This module balance task is no longer available.");
      const merged = mergeDetailWithTask(detail.task, data);
      detail.data = merged;
      detail.task = merged;
      if (activeDetail === detail && detail.modal?.dialog?.isConnected) {
        renderDetailState(detail, {loading: false});
      }
    } catch (error) {
      if (hadData) {
        if (!silent) toast("Task details could not be refreshed.");
      } else {
        renderDetailState(detail, {error});
      }
    } finally {
      detail.refreshing = false;
      scheduleDetailRefresh(detail);
    }
  }

  function destroyDetail(detail) {
    if (!detail) return;
    clearDetailRefresh(detail);
    detail.skeletons?.destroy();
    detail.alignmentObserver?.disconnect();
    detail.feedback?.destroy();
    for (const feedback of detail.innerFeedbacks) feedback.destroy();
    detail.innerFeedbacks = [];
    if (activeDetail === detail) activeDetail = null;
  }

  function openTask(task) {
    if (activeDetail) {
      activeDetail.modal.close({immediate: true, restoreFocus: false});
      activeDetail = null;
    }
    const detailRoot = text("div", "module-balance-detail");
    detailRoot.id = `module-balance-detail-${Math.random().toString(36).slice(2)}`;
    const scrollHost = text("div", "module-balance-detail-scroll-host");
    const detailViewport = text("div", "module-balance-detail-scroll");
    const body = text("div", "module-balance-detail-body");
    detailViewport.append(body);
    scrollHost.append(detailViewport);
    detailRoot.append(scrollHost);
    const detail = {
      task,
      modal: null,
      root: detailRoot,
      body,
      scrollHost,
      viewport: detailViewport,
      feedback: null,
      innerFeedbacks: [],
      skeletons: null,
      data: null,
      alignmentObserver: null,
      refreshTimer: 0,
      refreshing: false,
      buttons: [],
    };
    detail.feedback = createScrollFeedback({
      host: scrollHost,
      viewport: detailViewport,
      content: body,
      visibility: "hover",
      preserveBottomOnShrink: true,
      bottomInset: 8,
    });
    detail.modal = createModalDialog({
      glass,
      title: "Module balance task",
      titleIcon: createDialogTitleIcon(
        createMaskedIcon(
          opaqueMaskURL("module-balance.svg"),
          "plants-device-dialog-title-glyph"
        )
      ),
      className: "module-balance-detail-dialog",
      content: detailRoot,
      onClose: () => destroyDetail(detail),
    });
    activeDetail = detail;
    renderDetailState(detail, {loading: true});
    void loadDetail(detail);
  }

  function setButtonBusy(button, busy, label) {
    if (!button) return;
    const labelNode = button.querySelector(".wd-control-label");
    if (busy) {
      if (labelNode && !button.dataset.originalLabel) {
        button.dataset.originalLabel = labelNode.textContent;
      }
      if (labelNode) labelNode.textContent = label;
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    } else {
      if (labelNode && button.dataset.originalLabel) {
        labelNode.textContent = button.dataset.originalLabel;
        delete button.dataset.originalLabel;
      }
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }

  function setTaskBusy(taskId, activeButton) {
    const rows = element.querySelectorAll(
      `.module-balance-task-row[data-task-id="${CSS.escape(taskId)}"]`
    );
    for (const row of rows) {
      for (const button of row.querySelectorAll(".module-balance-task-action")) {
        if (button === activeButton) setButtonBusy(button, true, "Ending…");
        else button.disabled = true;
      }
    }
  }

  function resetTaskBusy(taskId) {
    const rows = element.querySelectorAll(
      `.module-balance-task-row[data-task-id="${CSS.escape(taskId)}"]`
    );
    for (const row of rows) {
      for (const button of row.querySelectorAll(".module-balance-task-action")) {
        setButtonBusy(button, false);
      }
    }
  }

  async function performEndTask(task, {trigger = null, detail = null} = {}) {
    setTaskBusy(task.id, trigger);
    if (detail) {
      for (const button of detail.buttons) button.disabled = true;
      setButtonBusy(trigger, true, "Ending…");
    }
    try {
      await repository.endTask(task.id);
      clearNotice();
      toast("Module balance task ended");
      if (detail) {
        detail.task = {...detail.task, status: "FINISHED"};
      }
      try {
        await Promise.all([
          refreshData({silent: true}),
          detail && activeDetail === detail ? loadDetail(detail) : Promise.resolve(),
        ]);
      } catch {
        showNotice(
          "The task was ended, but the latest module balance data could not be refreshed.",
          {reconnect: true}
        );
        toast("Task ended; refresh failed");
      }
    } catch {
      resetTaskBusy(task.id);
      if (detail) {
        for (const button of detail.buttons) button.disabled = false;
        setButtonBusy(trigger, false);
      }
      showNotice("The module balance task could not be ended. The current task state is unchanged; try again.");
      toast("Could not end module balance task");
    }
  }

  function runEndTask(task, options = {}) {
    if (!task?.id || queuedTaskIds.has(task.id)) return Promise.resolve();
    queuedTaskIds.add(task.id);
    setTaskBusy(task.id, options.trigger);
    if (options.detail) {
      for (const button of options.detail.buttons) button.disabled = true;
      setButtonBusy(options.trigger, true, "Ending…");
    }
    const operation = writeQueue.enqueue(() => performEndTask(task, options));
    return operation.finally(() => {
      queuedTaskIds.delete(task.id);
      if (options.detail && activeDetail === options.detail) {
        for (const button of options.detail.buttons) button.disabled = false;
        setButtonBusy(options.trigger, false);
      }
    });
  }

  function openEndConfirmation(task, trigger, {detail = null} = {}) {
    createConfirmDialog({
      glass,
      title: "End this module balance task?",
      description: `The active module balancing process for ${taskName(task)} will stop.`,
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

  function show(params = {}) {
    const nextSn = String(params?.sn || "").trim();
    if (nextSn !== state.sn) {
      state.sn = nextSn;
      loaded = false;
      lastLoadedAt = 0;
      loadGeneration += 1;
      loading = false;
      clearAutoRefresh();
      viewport.scrollTop = 0;
      pendingScrollTop = 0;
      skeletonSession?.destroy();
      skeletonSession = null;
    }
    visible = true;
    syncFilterBar();
    if (!loaded) {
      void loadInitial();
      return;
    }
    if (Date.now() - lastLoadedAt > 15_000) {
      void refreshData({silent: true}).catch(() => {});
    }
    scheduleAutoRefresh();
    requestAnimationFrame(() => pageScroll.sync());
  }

  function hide() {
    visible = false;
    clearAutoRefresh();
    if (activeDetail) {
      activeDetail.modal.close({immediate: true, restoreFocus: false});
      activeDetail = null;
    }
  }

  function snapshot() {
    return {scrollTop: viewport.scrollTop};
  }

  function restore(value = {}) {
    pendingScrollTop = Number(value?.scrollTop) || 0;
    requestAnimationFrame(() => {
      if (!content.querySelector(".module-balance-state")) {
        viewport.scrollTop = pendingScrollTop;
      }
      pageScroll.sync();
    });
  }

  function reset() {
    hide();
    loadGeneration += 1;
    loading = false;
    setButtonBusy(reconnectButton, false);
    loaded = false;
    lastLoadedAt = 0;
    state.ongoing = [];
    state.finished = [];
    state.access = {canOpen: false, canRead: false, canWrite: false};
    state.fallback = false;
    state.error = null;
    state.sn = "";
    state.timeZones.clear();
    timeZoneRequests.clear();
    sectionExpanded.ongoing = true;
    sectionExpanded.finished = true;
    filterBar.hidden = true;
    clearNotice();
    clearDisclosures();
    clearPageButtons();
    skeletonSession?.destroy();
    skeletonSession = null;
    content.replaceChildren();
  }

  function destroy() {
    destroyed = true;
    loadGeneration += 1;
    hide();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    skeletonSession?.destroy();
    clearDisclosures();
    pageScroll.destroy();
    clearPageButtons();
    glass?.removeSurface(reconnectButton);
    glass?.removeSurface(clearFilterButton);
    element.remove();
  }

  return {
    element,
    show,
    hide,
    refresh: () => loaded ? refreshData({silent: true}) : Promise.resolve(),
    snapshot,
    restore,
    reset,
    destroy,
    isVisible: () => visible,
  };
}
