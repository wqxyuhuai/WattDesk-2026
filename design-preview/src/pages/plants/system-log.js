import {createTextElement as text} from "../../foundations/dom.js";
import {formatAbsoluteDate,formatClockTime,zonedStartOfDay} from "../../foundations/time.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createSelectControl} from "../../components/select-control.js";
import {createSearchField} from "../../components/search-surface.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createStandardButton} from "../../components/controls.js";
import {createAvatar} from "../../components/avatar.js";
import {createImagePreview} from "../../components/image-preview.js";
import {createDatePicker} from "../../components/date-picker.js";
import {menuList,menuRow,mountMenu} from "../../components/menu-popover.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";

const PAGE_SIZE = 50;
const CATEGORY_OPTIONS = Object.freeze([
  {value: "", label: "All categories"},
  {value: 1, label: "Running"},
  {value: 2, label: "Warning"},
  {value: 3, label: "Fault"},
  {value: 0, label: "Manual input"},
]);

function icon(file, className) {
  return createMaskedIcon(opaqueMaskURL(file), className);
}

function measuredMenuWidth(anchor, options, {min = 160, max = 360, padding = 82} = {}) {
  const style = getComputedStyle(anchor);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const labelWidth = Math.max(
    ...options.map(option => context.measureText(String(option.label || option)).width),
  );
  return Math.min(max, Math.max(min, Math.ceil(labelWidth + padding)));
}

function typeIcon(typeCode) {
  const tone = typeCode === 0
    ? "manual"
    : typeCode === 2
      ? "warning"
      : typeCode === 3
        ? "fault"
        : "running";
  const file = typeCode === 0
    ? "icons/settings/operation-log.svg"
    : typeCode === 2 || typeCode === 3
      ? "asset-64.svg"
      : "plants/system-log/running.svg";
  const frame = text("span", `system-log-type-icon-frame is-${tone}`);
  frame.append(icon(file, "system-log-type-icon"));
  return frame;
}

function categoryOptionsWithIcons() {
  return CATEGORY_OPTIONS.map(option => Object.freeze({
    ...option,
    icon: option.value === "" ? null : typeIcon(Number(option.value)),
  }));
}

function typeBadge(record) {
  const badge = text("span", `system-log-type is-${record.typeTone}`);
  badge.append(typeIcon(record.typeCode), text("span", "system-log-type-label", record.typeLabel));
  return badge;
}

function dateTime(value, timeZone) {
  if (!value) return {date: "—", time: "—"};
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return {date: "—", time: "—"};
  return {
    date: formatAbsoluteDate(date, {timeZone}),
    time: formatClockTime(date, {seconds: true, timeZone}),
  };
}

function authorName(record) {
  return record.author?.name || (record.typeCode === 0 ? "Manual entry" : "System");
}

function initials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join("") || "?";
}

function createState(title, copy, {kind = "empty", onRetry = null} = {}) {
  const state = text("div", `system-log-state is-${kind}`);
  state.setAttribute("role", kind === "error" ? "alert" : "status");
  state.append(
    icon(kind === "error" ? "asset-64.svg" : "asset-52.svg", "system-log-state-icon"),
    text("p", "system-log-state-title", title),
    text("p", "system-log-state-copy", copy),
  );
  if (onRetry) {
    const retry = createStandardButton({label: "Retry", variant: "neutral", className: "system-log-retry"});
    retry.addEventListener("click", onRetry);
    state.append(retry);
  }
  return state;
}

function createListRow(record, {timeZone, glass, onOptions}) {
  const manual = record.detailAvailable;
  const row = text("div", `system-log-row${manual ? " is-manual is-expandable-host" : ""}`);
  const time = dateTime(record.createdAt, timeZone);
  const timeCell = text("time", "system-log-time", `${time.date} ${time.time}`);
  timeCell.dateTime = record.createdAt || "";
  const typeCell = text("span", "system-log-type-cell");
  typeCell.append(typeBadge(record));
  const messageCell = text("div", "system-log-message-cell");
  if (manual) {
    const copy = text("div", "system-log-manual-copy");
    const title = text("p", "system-log-manual-title", record.title || "Manual system log");
    const body = text("p", "system-log-message", record.message);
    const expand = text("button", "system-log-expand wd-control-state");
    expand.type = "button";
    expand.hidden = true;
    expand.textContent = "Show full text";
    let expanded = false;
    expand.addEventListener("click", event => {
      event.stopPropagation();
      expanded = !expanded;
      copy.classList.toggle("is-expanded", expanded);
      expand.textContent = expanded ? "Show less" : "Show full text";
    });
    copy.append(title, body, expand);
    messageCell.append(copy);
    queueMicrotask(() => {
      requestAnimationFrame(() => {
        const overflowing = title.scrollHeight > title.clientHeight + 1 ||
          body.scrollHeight > body.clientHeight + 1;
        expand.hidden = !overflowing;
        row.classList.toggle("is-truncated", overflowing);
      });
    });
  } else {
    messageCell.append(text("span", "system-log-message", record.message));
  }
  row.append(
    timeCell,
    typeCell,
    text("span", "system-log-device", record.deviceName),
    messageCell,
  );
  if (manual) {
    const options = createStandardButton({
      label: "System log options",
      iconOnly: true,
      className: "system-log-row-options",
      icon: icon("asset-70.svg", "system-log-row-options-icon"),
    });
    glass.addSurface({host: options, radius: 18});
    options.addEventListener("click", event => {
      event.stopPropagation();
      onOptions?.(options, record);
    });
    row.append(options);
    row.addEventListener("click", event => {
      if (event.target.closest("button")) return;
      const expand = row.querySelector(".system-log-expand:not([hidden])");
      expand?.click();
    });
    row.addEventListener("keydown", event => {
      if (event.target === options || !["Enter", " "].includes(event.key)) return;
      const expand = row.querySelector(".system-log-expand:not([hidden])");
      if (!expand) return;
      event.preventDefault();
      expand.click();
    });
    row.tabIndex = 0;
  }
  return row;
}

function attachmentCard(attachment) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "system-log-attachment wd-control-state";
  card.setAttribute("aria-label", `Open ${attachment.name}`);
  card.append(
    icon(attachment.kind === "image" ? "asset-64.svg" : "icons/settings/operation-log.svg", "system-log-attachment-icon"),
    text("span", "system-log-attachment-name", attachment.name, "Footnote/Medium"),
  );
  return card;
}

function createDetail(record, {timeZone, onBack, glass}) {
  const detail = text("article", "system-log-detail wd-discussion-card");
  const head = text("header", "system-log-detail-head");
  const back = createStandardButton({label: "Back to logs", variant: "neutral", className: "system-log-back"});
  back.addEventListener("click", onBack);
  const heading = text("div", "system-log-detail-heading");
  heading.append(
    text("p", "system-log-detail-kicker", "System log", "Caption1/Emphasized"),
    text("h2", "system-log-detail-title", record.title || record.message, "Title2/Emphasized"),
  );
  head.append(back, heading);

  const meta = text("div", "system-log-detail-meta");
  const time = dateTime(record.createdAt, timeZone);
  meta.append(
    typeBadge(record),
    text("span", "system-log-detail-device", record.deviceName, "Footnote/Medium"),
    text("time", "system-log-detail-time", `${time.date} ${time.time}`, "Footnote/Regular"),
  );
  if (record.author?.name) {
    const author = text("span", "system-log-detail-author");
    author.append(
      createAvatar(initials(record.author.name), {size: 22, src: record.author.avatar}),
      text("span", undefined, record.author.name, "Footnote/Medium"),
    );
    meta.append(author);
  }

  const body = text("div", "system-log-detail-copy", record.message, "Subheadline/Regular");
  const attachments = Array.isArray(record.attachments) ? record.attachments : [];
  if (attachments.length) {
    const gallery = text("div", "system-log-attachments");
    for (const attachment of attachments) {
      const card = attachmentCard(attachment);
      card.addEventListener("click", () => {
        if (attachment.kind === "image") {
          createImagePreview({
            glass,
            title: record.title || "System log image",
            images: attachments.filter(item => item.kind === "image"),
            startIndex: Math.max(0, attachments.filter(item => item.kind === "image").findIndex(item => item.id === attachment.id)),
          });
          return;
        }
        window.open(attachment.url, "_blank", "noopener,noreferrer");
      });
      gallery.append(card);
    }
    detail.append(head, meta, body, gallery);
  } else {
    detail.append(head, meta, body);
  }
  return detail;
}

export function createPlantSystemLog({
  plant,
  timeZone,
  systemOptions = [],
  initialPage = null,
  loadPage,
  loadDetail,
  createLog,
  updateLog,
  deleteLog,
  onOpenDetail,
  onBackToList,
  toast,
  glass,
  registerPanel,
  close,
  toggle,
}) {
  const element = text("section", "system-log-view is-dialog");
  element.setAttribute("aria-label", "System log");
  const toolbar = text("div", "system-log-toolbar");
  const listPane = text("div", "system-log-list-pane");
  const listHead = text("div", "system-log-list-head");
  listHead.append(
    text("span", "system-log-head-time", "Time", "Caption1/Emphasized"),
    text("span", "system-log-head-type", "Category", "Caption1/Emphasized"),
    text("span", "system-log-head-device", "System", "Caption1/Emphasized"),
    text("span", "system-log-head-message", "Message", "Caption1/Emphasized"),
  );
  const listBody = text("div", "system-log-list-body");
  const listViewport = text("div", "system-log-list-viewport");
  listViewport.tabIndex = 0;
  const listContent = text("div", "system-log-list-content");
  listViewport.append(listContent);
  listBody.append(listViewport);
  const pager = text("div", "wd-dialog-actions system-log-pager");
  const previous = createStandardButton({label: "Previous", variant: "neutral", className: "system-log-page-button"});
  const next = createStandardButton({label: "Next", variant: "neutral", className: "system-log-page-button"});
  const pageLabel = text("span", "system-log-page-label", "Page", "Footnote/Regular");
  const pageInput = document.createElement("input");
  pageInput.type = "number";
  pageInput.min = "1";
  pageInput.step = "1";
  pageInput.inputMode = "numeric";
  pageInput.className = "system-log-page-input wd-edit-field";
  pageInput.setAttribute("aria-label", "Go to system log page");
  const pageTotal = text("span", "system-log-page-total", "", "Footnote/Regular");
  const pagerMain = text("div", "system-log-pager-main");
  pagerMain.append(previous, pageLabel, pageInput, pageTotal, next);
  pager.append(pagerMain);
  listPane.append(listHead, listBody, pager);
  const detailPane = text("div", "system-log-detail-pane");
  const detailViewport = text("div", "system-log-detail-viewport");
  detailViewport.tabIndex = 0;
  const detailContent = text("div", "system-log-detail-content");
  detailViewport.append(detailContent);
  detailPane.append(detailViewport);
  detailPane.hidden = true;
  const editorPane = text("div", "system-log-editor-pane");
  editorPane.hidden = true;
  element.append(toolbar, listPane, detailPane, editorPane);

  let selectedDevice = "";
  let selectedType = "";
  let selectedDate = "";
  let query = "";
  let currentPage = 1;
  let pageData = initialPage && Array.isArray(initialPage.items) ? initialPage : null;
  let selectedLogId = "";
  let detailRecord = null;
  let requestId = 0;
  let searchTimer = 0;
  let destroyed = false;
  let editorHasUnsavedChanges = () => false;
  let discardEditorChanges = () => {};

  const deviceOptions = [
    {value: "", label: "All systems"},
    ...systemOptions,
  ];
  const filterShell = (kind, control, onClear) => {
    const shell = text("div", `system-log-filter-shell is-${kind}`);
    const clear = text("button", "system-log-filter-clear");
    clear.type = "button";
    clear.setAttribute("aria-label", `Clear ${kind} filter`);
    clear.append(createMaskedIcon(assetURL("tab-close.svg"), "system-log-filter-clear-icon"));
    clear.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      control.setValue("");
      onClear();
      control.element.focus({preventScroll: true});
    });
    shell.append(control.element, clear);
    return {
      element: shell,
      sync(value) {
        shell.classList.toggle("has-value", value !== "" && value !== null && value !== undefined);
      },
    };
  };
  let systemShell = null;
  const systemFilter = createSelectControl({
    label: "System",
    value: "",
    options: deviceOptions,
    variant: "adaptive",
    className: "system-log-filter is-system",
    menuWidth: () => measuredMenuWidth(systemFilter.element, deviceOptions, {min: 180, max: 360}),
    align: "start",
    alignOffset: 0,
    registerPanel,
    close,
    toggle,
    onChange: value => {
      selectedDevice = value || "";
      systemShell.sync(selectedDevice);
      void loadList({resetPage: true});
    },
  });
  systemShell = filterShell("system", systemFilter, () => {
    selectedDevice = "";
    systemShell.sync("");
    void loadList({resetPage: true});
  });
  let categoryShell = null;
  const categoryFilter = createSelectControl({
    label: "Category",
    value: "",
    options: categoryOptionsWithIcons(),
    variant: "adaptive",
    className: "system-log-filter is-category",
    menuWidth: () => measuredMenuWidth(categoryFilter.element, CATEGORY_OPTIONS, {min: 204, max: 252, padding: 112}),
    reserveIconSpace: true,
    align: "start",
    alignOffset: 0,
    registerPanel,
    close,
    toggle,
    onChange: value => {
      selectedType = value === "" ? "" : Number(value);
      categoryShell.sync(value);
      void loadList({resetPage: true});
    },
  });
  categoryShell = filterShell("category", categoryFilter, () => {
    selectedType = "";
    categoryShell.sync("");
    void loadList({resetPage: true});
  });
  const dateFilter = text("div", "system-log-date-filter");
  const dateTrigger = text("button", "system-log-filter is-time system-log-date-trigger wd-select-trigger wd-select--adaptive wd-control-state wd-edit-field");
  dateTrigger.type = "button";
  dateTrigger.setAttribute("aria-haspopup", "dialog");
  const dateValue = text("span", "wd-select-value system-log-date-value", "Any date");
  const dateIcon = createMaskedIcon(
    opaqueMaskURL("light/imgBoldTimeCalendar.svg"),
    "system-log-date-icon",
  );
  dateTrigger.append(dateValue, dateIcon);
  const dateClear = text("button", "system-log-filter-clear system-log-date-clear");
  dateClear.type = "button";
  dateClear.setAttribute("aria-label", "Clear date filter");
  dateClear.append(createMaskedIcon(assetURL("tab-close.svg"), "system-log-filter-clear-icon"));
  dateFilter.classList.add("is-clearable");
  dateFilter.append(dateTrigger, dateClear);
  const setSelectedDate = next => {
    selectedDate = next || "";
    dateValue.textContent = selectedDate
      ? selectedDate.replaceAll("-", "/")
      : "Any date";
    dateTrigger.dataset.value = selectedDate;
    dateFilter.classList.toggle("has-value", Boolean(selectedDate));
  };
  dateTrigger.addEventListener("click", () => {
    const today = new Date();
    createDatePicker({
      trigger: dateTrigger,
      glass,
      registerPanel,
      close,
      singleDate: true,
      presets: ["Today", "Yesterday"],
      maxDate: today,
      now: {
        year: today.getFullYear(),
        month: today.getMonth(),
        day: today.getDate(),
        hour: today.getHours(),
        minute: today.getMinutes(),
      },
      onApply(range) {
        const start = range.start;
        setSelectedDate([
          start.getFullYear(),
          String(start.getMonth() + 1).padStart(2, "0"),
          String(start.getDate()).padStart(2, "0"),
        ].join("-"));
        void loadList({resetPage: true});
      },
    });
  });
  dateClear.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    setSelectedDate("");
    void loadList({resetPage: true});
    dateTrigger.focus({preventScroll: true});
  });
  const search = createSearchField({
    glass,
    placeholder: "Search system log",
    label: "Search system log",
    className: "system-log-search",
    size: "compact",
    scalable: true,
  });
  search.input.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      query = search.input.value.trim();
      void loadList({resetPage: true});
    }, 300);
  });
  const filterGroup = text("div", "system-log-filter-group");
  filterGroup.append(systemShell.element, categoryShell.element, dateFilter);
  const addButton = createStandardButton({
    label: "New system log",
    iconOnly: true,
    className: "system-log-add",
    icon: createMaskedIcon(assetURL("plants/plus.svg"), "system-log-add-icon"),
  });
  addButton.addEventListener("click", () => showEditor());
  const toolbarSpacer = text("span", "system-log-toolbar-spacer");
  toolbar.append(filterGroup, toolbarSpacer, search.field, addButton);
  for (const button of [previous, next, addButton]) glass.addSurface({host: button, radius: 18});

  const listScroll = createScrollFeedback({
    host: listBody,
    viewport: listViewport,
    content: listContent,
    elastic: false,
    preserveBottomOnShrink: true,
    railGutter: 4,
  });
  const detailScroll = createScrollFeedback({
    host: detailPane,
    viewport: detailViewport,
    content: detailContent,
    elastic: true,
    preserveBottomOnShrink: true,
    railGutter: 4,
  });

  function renderPager() {
    const page = Number(pageData?.current || currentPage || 1);
    const pages = Math.max(1, Number(pageData?.pages || 1));
    pageLabel.textContent = "Page";
    pageTotal.textContent = `of ${pages}`;
    pageInput.max = String(pages);
    if (document.activeElement !== pageInput) pageInput.value = String(page);
    previous.disabled = page <= 1;
    next.disabled = page >= pages;
  }

  function renderList() {
    if (!pageData) return;
    const items = Array.isArray(pageData.items) ? pageData.items : [];
    if (!items.length) {
      const filtersApplied = Boolean(selectedDevice || selectedType !== "" || selectedDate || query);
      listContent.classList.add("is-state");
      listContent.replaceChildren(createState(
        filtersApplied ? "No logs match this view" : "No system logs yet",
        filtersApplied
          ? "Try another system, category or search term."
          : "System events appear here when the plant reports activity.",
      ));
      renderPager();
      listScroll.sync();
      return;
    }
    listContent.classList.remove("is-state");
    const fragment = document.createDocumentFragment();
    for (const record of items) {
      fragment.append(createListRow(record, {
        timeZone,
        glass,
        onOptions: (anchor, current) => openLogOptions(anchor, current),
      }));
    }
    listContent.replaceChildren(fragment);
    renderPager();
    listScroll.sync();
  }

  async function loadList({resetPage = false} = {}) {
    if (!loadPage) {
      renderList();
      return;
    }
    if (resetPage) currentPage = 1;
    const request = ++requestId;
    listPane.setAttribute("aria-busy", "true");
    try {
      const next = await loadPage({
        current: currentPage,
        size: PAGE_SIZE,
        subsystemId: selectedDevice,
        types: selectedType === "" ? [] : [selectedType],
        content: query,
        startTime: selectedDate
          ? zonedStartOfDay(selectedDate, {timeZone})
          : null,
      });
      if (destroyed || request !== requestId) return;
      pageData = next || {items: [], total: 0, current: currentPage, size: PAGE_SIZE, pages: 1};
      currentPage = Number(pageData.current || currentPage);
      renderList();
    } catch (error) {
      if (destroyed || request !== requestId) return;
      listContent.classList.add("is-state");
      listContent.replaceChildren(createState(
        "System logs could not be loaded",
        error?.message || "The system log request failed.",
        {kind: "error", onRetry: () => void loadList()},
      ));
      pageLabel.textContent = "Page";
      pageTotal.textContent = "";
      previous.disabled = true;
      next.disabled = true;
      listScroll.sync();
    } finally {
      if (!destroyed && request === requestId) listPane.removeAttribute("aria-busy");
    }
  }

  async function loadSelectedDetail(logId) {
    const fallback = pageData?.items?.find(item => item.id === logId) || null;
    if (!logId) return;
    selectedLogId = logId;
    detailContent.replaceChildren(createState("Loading system log", "Reading the selected manual log.", {kind: "loading"}));
    detailPane.hidden = false;
    listPane.hidden = true;
    try {
      const record = loadDetail ? await loadDetail(logId) : fallback;
      if (destroyed || selectedLogId !== logId) return;
      detailRecord = record?.detailAvailable === false ? null : (record || fallback);
      if (!detailRecord) throw new Error("This manual system log is no longer available.");
      detailContent.replaceChildren(createDetail(detailRecord, {
        timeZone,
        glass,
        onBack: () => {
          onBackToList?.();
          show({});
        },
      }));
      detailScroll.sync();
    } catch (error) {
      if (destroyed || selectedLogId !== logId) return;
      detailContent.replaceChildren(createState(
        "System log unavailable",
        error?.message || "The selected log could not be opened.",
        {
          kind: "error",
          onRetry: () => {
            void loadSelectedDetail(logId);
          },
        },
      ));
      detailScroll.sync();
    }
  }

  const jumpToPage = () => {
    const pages = Math.max(1, Number(pageData?.pages || 1));
    const requested = Math.max(1, Math.min(pages, Number(pageInput.value) || currentPage));
    pageInput.value = String(requested);
    if (requested === currentPage) return;
    currentPage = requested;
    void loadList();
  };
  pageInput.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    jumpToPage();
  });
  pageInput.addEventListener("change", jumpToPage);

  function openLogOptions(anchor, record) {
    const panel = text("div", "popover popover--menu system-log-actions-menu");
    const listNode = menuList();
    const edit = menuRow("Edit", {
      iconNode: createMaskedIcon(
        assetURL("plants/devices/actions/rename.svg"),
        "system-log-menu-icon",
      ),
      showCheck: false,
      onSelect: () => {
        close?.(true);
        showEditor(record);
      },
    });
    const remove = menuRow("Delete", {
      iconNode: createMaskedIcon(
        assetURL("plants/devices/actions/delete.svg"),
        "system-log-menu-icon",
      ),
      showCheck: false,
      onSelect: () => {
        close?.(true);
        createConfirmDialog({
          glass,
          title: "Delete system log",
          description: `Delete “${record.title || record.message}”? This cannot be undone.`,
          confirmLabel: "Delete",
          danger: true,
          onConfirm: async () => {
            try {
              if (!deleteLog) throw new Error("Deleting system logs is not available.");
              await deleteLog(record.id);
              toast?.("System log deleted");
              await loadList({resetPage: true});
            } catch (error) {
              toast?.(error?.message || "The system log could not be deleted.");
            }
          },
        });
      },
    });
    remove.classList.add("is-danger");
    listNode.append(edit, remove);
    mountMenu(panel, {label: "System log actions", children: [listNode]});
    registerPanel(panel, anchor, {
      label: "System log actions",
      align: "end",
      radius: 30,
      width: 176,
    });
  }

  let editorSystemFilter = null;
  function showEditor(record = null) {
    close?.(true);
    element.classList.add("is-editing");
    toolbar.hidden = true;
    listPane.hidden = true;
    detailPane.hidden = true;
    editorPane.hidden = false;
    editorPane.replaceChildren();
    const onlySystem = systemOptions.length === 1 ? String(systemOptions[0]?.value || "") : "";
    const initialSystem = record ? record.deviceId || "" : onlySystem;
    const initialTitle = record?.title || "";
    const initialContent = record?.message || "";
    const isDirty = () => (
      editorSystem !== initialSystem ||
      titleInput?.value !== initialTitle ||
      contentInput?.value !== initialContent
    );
    const head = text("header", "system-log-editor-head");
    const back = createStandardButton({label: "Back to logs", variant: "neutral", className: "system-log-back"});
    const requestEditorExit = () => {
      if (!isDirty()) {
        show({});
        return;
      }
      createConfirmDialog({
        glass,
        title: "Discard changes?",
        description: "Your changes to this system log have not been saved.",
        confirmLabel: "Discard",
        cancelLabel: "Stay",
        danger: true,
        onConfirm: () => show({}),
      });
    };
    back.addEventListener("click", requestEditorExit);
    glass.addSurface({host: back, radius: 18});
    head.append(back);
    const form = text("form", "system-log-editor-form");
    let editorSystem = initialSystem;
    const error = text("p", "system-log-editor-error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    editorSystemFilter?.destroy();
    editorSystemFilter = createSelectControl({
      label: "System",
      value: editorSystem,
      options: systemOptions,
      variant: "adaptive",
      className: "system-log-editor-system",
      placeholder: "Choose system",
      menuWidth: () => measuredMenuWidth(editorSystemFilter.element, systemOptions, {min: 180, max: 360}),
      align: "start",
      alignOffset: 0,
      registerPanel,
      close,
      toggle,
      onChange: value => {
        editorSystem = value || "";
        editorSystemFilter.element.classList.toggle("is-invalid", !editorSystem);
        if (editorSystem) error.hidden = true;
      },
    });
    const contentCard = text("div", "system-log-editor-document wd-discussion-card");
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "system-log-editor-heading";
    titleInput.maxLength = 120;
    titleInput.placeholder = "Title";
    titleInput.value = initialTitle;
    titleInput.setAttribute("aria-label", "System log title");
    const documentRule = text("span", "system-log-editor-rule");
    documentRule.setAttribute("aria-hidden", "true");
    const contentInput = document.createElement("textarea");
    contentInput.className = "system-log-editor-textarea";
    contentInput.maxLength = 4000;
    contentInput.placeholder = "Write a system log…";
    contentInput.value = initialContent;
    contentInput.setAttribute("aria-label", "System log content");
    contentCard.append(titleInput, documentRule, contentInput);
    const systemRow = text("div", "system-log-editor-system-row");
    systemRow.append(editorSystemFilter.element, error);
    const actions = text("div", "wd-dialog-actions system-log-editor-actions");
    const cancel = createStandardButton({label: "Cancel", variant: "neutral"});
    const create = createStandardButton({
      label: record ? "Save changes" : "Create log",
      variant: "primary",
    });
    cancel.addEventListener("click", requestEditorExit);
    for (const button of [cancel, create]) glass.addSurface({host: button, radius: 18});
    actions.append(cancel, create);
    form.append(systemRow, contentCard, actions);
    editorPane.append(head, form);
    editorHasUnsavedChanges = isDirty;
    discardEditorChanges = () => show({});
    titleInput.addEventListener("input", () => {
      if (titleInput.value.trim()) titleInput.setAttribute("aria-invalid", "false");
    });
    contentInput.addEventListener("input", () => {
      if (contentInput.value.trim()) contentInput.setAttribute("aria-invalid", "false");
    });

    create.addEventListener("click", async () => {
      const title = titleInput.value.trim();
      const content = contentInput.value.trim();
      if (!editorSystem || !title || !content) {
        error.textContent = !editorSystem
          ? "Choose the related system."
          : !title
            ? "Enter a title."
            : "Enter the log content.";
        error.hidden = false;
        editorSystemFilter.element.classList.toggle("is-invalid", !editorSystem);
        titleInput.setAttribute("aria-invalid", String(Boolean(editorSystem)&&!title));
        contentInput.setAttribute("aria-invalid", String(Boolean(editorSystem)&&Boolean(title)&&!content));
        (!editorSystem ? editorSystemFilter.element : !title ? titleInput : contentInput)
          .focus({preventScroll: true});
        return;
      }
      titleInput.setAttribute("aria-invalid", "false");
      contentInput.setAttribute("aria-invalid", "false");
      error.hidden = true;
      create.disabled = true;
      cancel.disabled = true;
      try {
        const deviceLabel = (
          systemOptions.find(option => String(option.value) === String(editorSystem))?.label ||
          "Device"
        ).split(" · ")[0];
        const details = record?.attachments?.map(attachment => ({
          type: attachment.kind === "image" ? 5 : 6,
          description: attachment.name,
          content: attachment.url,
        })) || [];
        if (record) {
          if (!updateLog) throw new Error("Editing system logs is not available.");
          await updateLog({
            plantLogId: record.id,
            plantId: plant?.id || "",
            subSysId: editorSystem,
            deviceName: deviceLabel,
            title,
            content,
            logDetailList: details,
          });
          toast?.("System log updated");
        } else {
          if (!createLog) throw new Error("Creating system logs is not available.");
          await createLog({
            plantId: plant?.id || "",
            subSysId: editorSystem,
            deviceName: deviceLabel,
            title,
            content,
            logDetailList: details,
          });
          toast?.("System log created");
        }
        show({});
        await loadList({resetPage: true});
      } catch (submitError) {
        error.textContent = submitError?.message || "The system log could not be saved.";
        error.hidden = false;
      } finally {
        create.disabled = false;
        cancel.disabled = false;
      }
    });
  }

  function show({logId = ""} = {}) {
    close?.(true);
    element.classList.remove("is-editing");
    editorPane.hidden = true;
    toolbar.hidden = false;
    editorHasUnsavedChanges = () => false;
    discardEditorChanges = () => {};
    if (logId) {
      void loadSelectedDetail(String(logId));
      return;
    }
    selectedLogId = "";
    detailRecord = null;
    detailPane.hidden = true;
    listPane.hidden = false;
  }

  keepInitialPage();
  if (pageData) {
    renderList();
    void loadList();
  } else {
    listContent.classList.add("is-state");
    listContent.replaceChildren(createState("Loading system logs", "Reading the latest plant activity."));
    void loadList();
  }

  function keepInitialPage() {
    if (!pageData) return;
    currentPage = Number(pageData.current || 1);
  }

  previous.addEventListener("click", () => {
    if (currentPage <= 1) return;
    currentPage -= 1;
    void loadList();
  });
  next.addEventListener("click", () => {
    const pages = Math.max(1, Number(pageData?.pages || 1));
    if (currentPage >= pages) return;
    currentPage += 1;
    void loadList();
  });

  return {
    element,
    show,
    destroy() {
      destroyed = true;
      clearTimeout(searchTimer);
      requestId += 1;
      systemFilter.destroy();
      categoryFilter.destroy();
      editorSystemFilter?.destroy();
      listScroll.destroy();
      detailScroll.destroy();
    },
    hasUnsavedChanges: () => editorHasUnsavedChanges(),
    discardChanges: () => discardEditorChanges(),
  };
}
