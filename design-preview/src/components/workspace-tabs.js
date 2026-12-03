import {applyTypeStyle} from "../foundations/typography.js";
import {classifyCornerProfile} from "../foundations/geometry.js";
import {assetURL,isNeutralIconFile,opaqueMaskURL} from "./icons.js";
import {motionDuration,motionEasing} from "../foundations/motion.js";

const MAX_TAB_WIDTH = 180;
const MIN_TAB_WIDTH = 58;
const TITLE_MAX_LENGTH = 28;
const DRAG_THRESHOLD = 4;

function capTitle(value) {
  const clean = String(value || "").trim();
  return [...clean].slice(0, TITLE_MAX_LENGTH).join("");
}

export function createWorkspaceTabs({
  container,
  addButton,
  createIcon,
  panelId,
  onSelect = null,
  onBeforeSelect = null,
  onBeforeClose = null,
  onClose = null,
  onMount = null,
  onUnmount = null,
  captureState = () => null,
  restoreState = () => null,
  onEmpty = null,
  mountTab = null,
  onStateChange = null
}) {
  // The page assigns its state callbacks after the shell constructs this
  // component, so keep mutable references instead of freezing constructor
  // defaults into every later interaction.
  let selectHandler = onSelect;
  let beforeSelectHandler = onBeforeSelect;
  let beforeCloseHandler = onBeforeClose;
  let closeHandler = onClose;
  let mountHandler = onMount;
  let unmountHandler = onUnmount;
  let captureHandler = captureState;
  let restoreHandler = restoreState;
  let emptyHandler = onEmpty;
  let tabMountHandler = mountTab;
  let stateChangeHandler = onStateChange;
  const list = document.createElement("div");
  list.className = "workspace-tab-list";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Workspace tabs");
  const instructions = document.createElement("span");
  instructions.className = "workspace-tab-instructions";
  instructions.id = `workspace-tab-instructions-${Math.random().toString(36).slice(2)}`;
  instructions.setAttribute("aria-live", "polite");
  instructions.textContent = "Drag tabs to reorder. With a keyboard, press Control plus Shift plus Left or Right Arrow.";
  list.setAttribute("aria-describedby", instructions.id);

  const tooltip = document.createElement("div");
  tooltip.className = "workspace-tab-tooltip wd-glass--surface wd-glass-popup";
  tooltip.id = "workspace-tab-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  // Keep the label separate from the glass material. Assigning textContent on
  // the host would remove the mounted .wd-glass-material child.
  const tooltipText = document.createElement("span");
  tooltipText.className = "wd-tooltip-text";
  tooltip.append(tooltipText);
  let glass = null;
  let tooltipMounted = false;

  let tabs = [];
  let activeId = null;
  let tooltipTimer = 0;
  let resizeFrame = 0;
  let tooltipFrame = 0;
  let tooltipTab = null;
  let pointerInsideList = false;
  let widthsFrozen = false;
  let frozenTabWidth = "";
  let frozenWidths = new Map();
  let frozenSpacer = null;
  let frozenScrollLeft = 0;
  const closing = new WeakSet();
  const reorderAnimations = new Map();
  let dragState = null;
  let suppressClickUntil = 0;
  let dragAutoScrollFrame = 0;

  container.classList.add("workspace-tabs");
  container.prepend(list);
  list.after(addButton);
  container.append(instructions, tooltip);

  function setGlass(material) {
    if (!material) return;
    glass = material;
    // The shell exists before the page creates its material. Mount the
    // tooltip lazily, once, so every tab tooltip inherits the shared Glass
    // Surface without the shell importing a second material.
    if (!tooltipMounted) {
      glass.addSurface({host: tooltip, radius: 12, interactive: false});
      tooltipMounted = true;
    }
  }

  const titleOf = state => capTitle(state.title || "Home");
  const fullTitleOf = state => String(state.fullTitle || state.title || "Home").trim() || "Home";
  const labelOf = tab => tab.querySelector(".workspace-tab-label");
  const overflowOf = tab => {
    const label = labelOf(tab);
    return !!label && label.scrollWidth > label.clientWidth + 1;
  };

  function hideTooltip() {
    tooltipTab = null;
    tooltip.hidden = true;
    for (const tab of tabs) tab.removeAttribute("aria-describedby");
  }

  // A tooltip is anchored to its tab, not to the viewport. Re-measure on every
  // scroll and viewport change just like the shared popover controller; tab
  // strips can scroll horizontally inside the page, so a one-time rect would
  // leave the label floating over the wrong tab.
  function positionTooltip() {
    const tab = tooltipTab;
    if (!tab || !tab.isConnected || !overflowOf(tab)) {
      hideTooltip();
      return;
    }
    const rect = tab.getBoundingClientRect();
    const visibleWidth = Math.min(rect.right, innerWidth) - Math.max(rect.left, 0);
    const visibleHeight = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
    if (rect.width <= 0 || rect.height <= 0 ||
        visibleWidth * visibleHeight < rect.width * rect.height * 0.5) {
      hideTooltip();
      return;
    }
    Object.assign(tooltip.style, {
      left: Math.max(8, Math.min(innerWidth - tooltip.offsetWidth - 8, rect.left + rect.width / 2 - tooltip.offsetWidth / 2)) + "px",
      top: rect.bottom + 8 + "px"
    });
  }

  function scheduleTooltip() {
    if (tooltipFrame || tooltip.hidden) return;
    tooltipFrame = requestAnimationFrame(() => {
      tooltipFrame = 0;
      positionTooltip();
    });
  }

  function updateTooltip(tab) {
    if (!tab || !overflowOf(tab)) {
      hideTooltip();
      return;
    }
    tooltipTab = tab;
    tooltipText.textContent = fullTitleOf(tab._state);
    tooltip.hidden = false;
    positionTooltip();
    if (!tooltip.hidden) tab.setAttribute("aria-describedby", tooltip.id);
  }

  // A route change can rename the tab while its tooltip is open. Re-read the
  // stored title and re-measure rather than leaving stale text over the tab.
  function refreshTooltip(tab) {
    if (tooltipTab !== tab) return;
    if (!overflowOf(tab)) {
      hideTooltip();
      return;
    }
    tooltipText.textContent = titleOf(tab._state);
    positionTooltip();
  }

  function updateOverflow(tab) {
    tab.classList.toggle("has-overflow", overflowOf(tab));
  }

  function resolveTabWidth(count = tabs.length) {
    const styles = getComputedStyle(list);
    const gap = parseFloat(styles.gap) || 5;
    const addGap = parseFloat(getComputedStyle(container).gap) || 5;
    const addWidth = addButton.offsetWidth || 28;
    const available = Math.max(0, container.clientWidth - addWidth - addGap);
    const safeCount = Math.max(1, count);
    const naturalWidth = (available - (safeCount - 1) * gap) / safeCount;
    return {
      gap,
      naturalWidth,
      width: Math.min(MAX_TAB_WIDTH, Math.max(MIN_TAB_WIDTH, naturalWidth))
    };
  }

  function layout() {
    if (widthsFrozen) {
      applyFrozenLayout();
      for (const tab of tabs) updateOverflow(tab);
      return frozenTabWidth;
    }
    const {naturalWidth, width} = resolveTabWidth();
    // Once the natural slots reach the available lane, fill the lane so the
    // Add button stays pinned to the right edge while a new tab unfolds.
    list.classList.toggle("is-slot-filled", tabs.length > 1 && naturalWidth <= MAX_TAB_WIDTH + 0.01);
    list.style.setProperty("--workspace-tab-width", width + "px");
    // Once the tabs no longer fit at the readable minimum, keep that width and
    // scroll the strip instead of squeezing labels into illegibility.
    const overflow = tabs.length > 1 && naturalWidth < MIN_TAB_WIDTH;
    list.classList.toggle("is-overflowing", overflow);
    if (overflow) {
      const active = tabs.find(tab => tab._state.id === activeId);
      const left = active?.offsetLeft ?? 0;
      const right = left + (active?.offsetWidth ?? 0);
      if (left < list.scrollLeft) list.scrollLeft = left;
      else if (right > list.scrollLeft + list.clientWidth) list.scrollLeft = right - list.clientWidth;
    } else if (list.scrollLeft !== 0) {
      list.scrollLeft = 0;
    }
    for (const tab of tabs) updateOverflow(tab);
    return width + "px";
  }

  function applyFrozenLayout() {
    if (!frozenTabWidth) return;
    list.style.setProperty("--workspace-tab-width", frozenTabWidth);
    for (const tab of tabs) {
      const frozen = frozenWidths.get(tab);
      if (!frozen) continue;
      tab.style.flexBasis = frozen + "px";
      tab.style.width = frozen + "px";
      tab.style.maxWidth = frozen + "px";
      tab.style.minWidth = frozen + "px";
    }
  }

  function freezeWidths() {
    if (widthsFrozen) return;
    widthsFrozen = true;
    frozenTabWidth = getComputedStyle(list).getPropertyValue("--workspace-tab-width").trim() || `${tabs[0]?.offsetWidth || MAX_TAB_WIDTH}px`;
    frozenWidths = new Map();
    for (const tab of tabs) {
      // The workspace can be scaled; freeze the layout width, not the
      // on-screen rectangle, otherwise the strip shrinks under the pointer.
      frozenWidths.set(tab, tab.offsetWidth);
    }
    applyFrozenLayout();
  }

  function releaseFrozenWidths() {
    if (!widthsFrozen) return;
    widthsFrozen = false;
    frozenTabWidth = "";
    for (const tab of tabs) {
      tab.style.removeProperty("flex-basis");
      tab.style.removeProperty("width");
      tab.style.removeProperty("max-width");
      tab.style.removeProperty("min-width");
    }
    frozenWidths.clear();
    frozenSpacer?.remove();
    frozenSpacer = null;
    frozenScrollLeft = 0;
    scheduleLayout();
  }

  function reserveFrozenSlot(tab) {
    const styles = getComputedStyle(list);
    const gap = parseFloat(styles.gap) || 5;
    frozenScrollLeft = list.scrollLeft;
    if (!frozenSpacer) {
      frozenSpacer = document.createElement("div");
      frozenSpacer.className = "workspace-tab-freeze-spacer";
      frozenSpacer.setAttribute("aria-hidden", "true");
      list.append(frozenSpacer);
    }
    const removed = tab.offsetWidth + (tabs.length > 1 ? gap : 0);
    const reserved = (parseFloat(frozenSpacer.style.width) || 0) + removed;
    frozenSpacer.style.setProperty("--workspace-freeze-width", reserved + "px");
  }

  function scheduleLayout() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(layout);
  }

  function notifyStateChange() {
    stateChangeHandler?.();
  }

  function createRouteIcon(file) {
    const icon = document.createElement("span");
    icon.className = "workspace-tab-icon";
    if (isNeutralIconFile(file)) icon.classList.add("is-neutral-icon");
    const mono = document.createElement("span");
    mono.className = "workspace-tab-icon-layer workspace-tab-icon-mono";
    const maskSource = isNeutralIconFile(file) ? opaqueMaskURL(file) : assetURL(file);
    mono.style.setProperty("--icon-mask", `url("${maskSource}")`);
    const color = document.createElement("span");
    color.className = "workspace-tab-icon-layer workspace-tab-icon-color";
    const image = document.createElement("img");
    image.src = `./home-assets/${file}`;
    image.alt = "";
    image.draggable = false;
    color.append(image);
    icon.append(color, mono);
    return icon;
  }

  function createHomeIcon() {
    const icon = document.createElement("span");
    icon.className = "workspace-tab-icon";
    const mono = createIcon("home");
    mono.classList.add("workspace-tab-icon-layer", "workspace-tab-icon-mono");
    icon.append(mono);
    return icon;
  }

  function animateSiblingReorder(previous, movedTab) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const tab of tabs) {
      if (tab === movedTab) continue;
      const before = previous.get(tab);
      if (!before) continue;
      const after = tab.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5) continue;
      reorderAnimations.get(tab)?.cancel();
      if (reduced) continue;
      const animation = tab.animate(
        [{translate: `${dx}px ${dy}px`}, {translate: "0 0"}],
        {duration: motionDuration("--wd-motion-tab-out"), easing: motionEasing("--wd-ease-tab-in")}
      );
      reorderAnimations.set(tab, animation);
      animation.finished.catch(() => {}).finally(() => {
        if (reorderAnimations.get(tab) === animation) reorderAnimations.delete(tab);
      });
    }
  }

  function applyOrder(nextTabs, movedTab = null) {
    if (nextTabs.length !== tabs.length) return false;
    if (nextTabs.every((tab, index) => tab === tabs[index])) return false;
    const previous = new Map(tabs.map(tab => [tab, tab.getBoundingClientRect()]));
    tabs = nextTabs;
    for (const tab of tabs) list.insertBefore(tab, frozenSpacer);
    animateSiblingReorder(previous, movedTab);
    return true;
  }

  function reorderTab(tab, nextIndex, {movedWithPointer = false} = {}) {
    const currentIndex = tabs.indexOf(tab);
    if (currentIndex < 0) return false;
    const others = tabs.filter(item => item !== tab);
    const target = Math.max(0, Math.min(others.length, nextIndex));
    const next = [...others];
    next.splice(target, 0, tab);
    if (!applyOrder(next, movedWithPointer ? tab : null)) return false;
    updateOverflow(tab);
    notifyStateChange();
    return true;
  }

  function moveTabBy(tab, direction) {
    const current = tabs.indexOf(tab);
    if (current < 0) return false;
    const target = Math.max(0, Math.min(tabs.length - 1, current + direction));
    if (target === current || !reorderTab(tab, target)) return false;
    instructions.textContent = `${titleOf(tab._state)} tab moved to position ${target + 1} of ${tabs.length}.`;
    scheduleLayout();
    return true;
  }

  function positionDraggedTab(clientX) {
    const drag = dragState;
    if (!drag?.started) return;
    const listRect = list.getBoundingClientRect();
    const pointerX = list.scrollLeft + clientX - listRect.left;
    const others = tabs.filter(item => item !== drag.tab);
    const nextIndex = others.filter(item => item.offsetLeft + item.offsetWidth / 2 < pointerX).length;
    if (nextIndex !== tabs.indexOf(drag.tab)) {
      reorderTab(drag.tab, nextIndex, {movedWithPointer: true});
      // Moving a captured DOM node to a new sibling position can implicitly
      // release capture in Chromium. Rebind it immediately so the drag can
      // continue across more than one tab.
      try {
        drag.tab.setPointerCapture?.(event.pointerId);
      } catch {
        // A cancelled pointer is handled by the browser's pointerup/cancel.
      }
    }
    const currentLeft = listRect.left + drag.tab.offsetLeft - list.scrollLeft;
    const desiredLeft = clientX - drag.grabOffsetX;
    drag.tab.style.translate = `${desiredLeft - currentLeft}px 0`;
  }

  function updatePointerOrder(event) {
    if (!dragState?.started) return;
    event.preventDefault();
    dragState.lastClientX = event.clientX;
    positionDraggedTab(event.clientX);
  }

  function autoScrollDrag() {
    dragAutoScrollFrame = 0;
    const drag = dragState;
    if (!drag?.started || !list.classList.contains("is-overflowing")) return;
    const listRect = list.getBoundingClientRect();
    const edge = 28;
    let delta = 0;
    if (drag.lastClientX < listRect.left + edge) {
      delta = -Math.min(12, listRect.left + edge - drag.lastClientX);
    } else if (drag.lastClientX > listRect.right - edge) {
      delta = Math.min(12, drag.lastClientX - listRect.right + edge);
    }
    if (delta) {
      const previous = list.scrollLeft;
      list.scrollLeft = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, list.scrollLeft + delta));
      if (list.scrollLeft !== previous) positionDraggedTab(drag.lastClientX);
    }
    dragAutoScrollFrame = requestAnimationFrame(autoScrollDrag);
  }

  function startPointerDrag(event) {
    if (!dragState || dragState.started) return;
    dragState.started = true;
    dragState.lastClientX = event.clientX;
    freezeWidths();
    list.classList.add("is-reordering");
    dragState.tab.classList.add("is-dragging");
    hideTooltip();
    dragState.tab.setPointerCapture?.(event.pointerId);
    dragAutoScrollFrame = requestAnimationFrame(autoScrollDrag);
  }

  function endPointerDrag(tab, event, {cancelled = false} = {}) {
    const drag = dragState;
    if (!drag || drag.tab !== tab || drag.pointerId !== event.pointerId) return;
    dragState = null;
    cancelAnimationFrame(dragAutoScrollFrame);
    dragAutoScrollFrame = 0;
    try {
      if (tab.hasPointerCapture?.(event.pointerId)) tab.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already have been released by the browser.
    }
    if (!drag.started) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = tab.style.translate || "0 0";
    tab.classList.remove("is-dragging");
    list.classList.remove("is-reordering");
    suppressClickUntil = performance.now() + 320;
    if (!cancelled && !reduced) {
      const animation = tab.animate(
        [{translate: from}, {translate: "0 0"}],
        {duration: motionDuration("--wd-motion-tab-out"), easing: motionEasing("--wd-ease-tab-in")}
      );
      animation.finished.catch(() => {}).finally(() => tab.style.removeProperty("translate"));
    } else {
      tab.style.removeProperty("translate");
    }
    instructions.textContent = `${titleOf(tab._state)} tab moved to position ${tabs.indexOf(tab) + 1} of ${tabs.length}.`;
    releaseFrozenWidths();
    const focusTarget = drag.wasActive ? tab : tabs.find(item => item._state.id === activeId);
    focusTarget?.focus({preventScroll: true});
    hideTooltip();
    scheduleLayout();
  }

  function build(state) {
    const title = titleOf(state);
    const fullTitle = fullTitleOf(state);
    const tab = document.createElement("div");
    tab.className = "wd-control-state target-tab workspace-tab";
    tab._state = {...state, title};
    tab.dataset.tabId = state.id;
    tab.dataset.kind = state.kind;
    tab.id = `workspace-tab-${state.id}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", "false");
    tab.setAttribute("aria-keyshortcuts", "Control+Shift+ArrowLeft Control+Shift+ArrowRight");
    if (panelId) tab.setAttribute("aria-controls", panelId);
    if (state.kind === "home") tab.setAttribute("aria-label", "Home tab");
    else tab.setAttribute("aria-label", `${fullTitle} tab`);
    tab.tabIndex = -1;

    const icon = state.iconFile ? createRouteIcon(state.iconFile) : createHomeIcon();
    const label = document.createElement("span");
    label.className = "workspace-tab-label wd-control-label";
    label.textContent = title;

    const action = document.createElement("span");
    action.className = "workspace-tab-action";
    action.setAttribute("aria-hidden", "true");

    const close = document.createElement("button");
    close.type = "button";
    close.className = "workspace-tab-close";
    close.tabIndex = -1;
    close.setAttribute("aria-label", `Close ${fullTitle} tab`);
    const closeIcon = document.createElement("span");
    closeIcon.className = "workspace-tab-close-icon";
    close.append(closeIcon);

    action.append(close);
    tab.append(icon, label, action);
    applyTypeStyle(tab, "14/14 medium");
    closeIcon.style.setProperty("--icon-mask", `url("${new URL("../../home-assets/tab-close.svg", import.meta.url).href}")`);
    classifyCornerProfile(tab);

    close.addEventListener("click", event => {
      event.stopPropagation();
      closeTab(tab);
    });
    close.addEventListener("pointerdown", event => event.stopPropagation());
    close.addEventListener("focus", () => updateTooltip(tab));
    close.addEventListener("blur", hideTooltip);

    tab.addEventListener("click", event => {
      if (performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      activate(tab);
    });
    tab.addEventListener("keydown", event => {
      if (event.target !== tab) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate(tab);
      }
    });
    tab.addEventListener("pointerenter", () => {
      clearTimeout(tooltipTimer);
      tooltipTimer = setTimeout(() => updateTooltip(tab), 320);
    });
    tab.addEventListener("pointerleave", () => {
      clearTimeout(tooltipTimer);
      hideTooltip();
    });
    tab.addEventListener("focus", () => updateTooltip(tab));
    tab.addEventListener("blur", () => {
      if (document.activeElement !== tab) hideTooltip();
    });
    tab.addEventListener("keydown", event => {
      if (event.target !== tab) return;
      const index = tabs.indexOf(tab);
      if ((event.ctrlKey || event.metaKey) && event.shiftKey &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        moveTabBy(tab, event.key === "ArrowRight" ? 1 : -1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(index + direction + tabs.length) % tabs.length];
        if (activate(next)) next?.focus();
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        closeTab(tab);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const target = event.key === "Home" ? tabs[0] : tabs.at(-1);
        activate(target);
        target?.focus();
      }
    });
    tab.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.isPrimary === false || event.target.closest(".workspace-tab-close")) return;
      const rect = tab.getBoundingClientRect();
      dragState = {
        tab,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        grabOffsetX: event.clientX - rect.left,
        wasActive: tab._state.id === activeId,
        started: false
      };
      tab.setPointerCapture?.(event.pointerId);
    });
    tab.addEventListener("pointermove", event => {
      if (!dragState || dragState.tab !== tab || dragState.pointerId !== event.pointerId) return;
      if (!dragState.started) {
        const dx = event.clientX - dragState.startX;
        const dy = event.clientY - dragState.startY;
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) return;
        startPointerDrag(event);
      }
      updatePointerOrder(event);
    });
    tab.addEventListener("pointerup", event => endPointerDrag(tab, event));
    tab.addEventListener("pointercancel", event => endPointerDrag(tab, event, {cancelled: true}));
    tab.addEventListener("lostpointercapture", event => {
      if (dragState?.started && dragState.tab === tab) {
        try {
          tab.setPointerCapture(event.pointerId);
          return;
        } catch {
          // Fall through to the normal cancellation path.
        }
      }
      endPointerDrag(tab, event, {cancelled: true});
    });

    tabMountHandler?.(tab, tab._state);
    mountHandler?.(tab, tab._state);
    return tab;
  }

  function captureCurrent() {
    const tab = tabs.find(item => item._state.id === activeId);
    if (!tab) return;
    const snapshot = captureHandler();
    if (snapshot !== undefined) tab._state.snapshot = snapshot;
  }

  function syncSelected(tab) {
    const closable = tabs.length > 1;
    for (const item of tabs) {
      const selected = item === tab;
      item.classList.toggle("selected", selected);
      item.classList.toggle("muted", !selected);
      item.classList.toggle("is-last-tab", !closable);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const close = item.querySelector(".workspace-tab-close");
      close.tabIndex = selected && closable ? 0 : -1;
      close.setAttribute("aria-hidden", selected && closable ? "false" : "true");
      close.disabled = !closable;
    }
  }

  function activate(tab, {restore = true, force = false} = {}) {
    if (!tab) return false;
    if (tab._state.id === activeId) {
      selectHandler?.(tab._state, tab);
      return true;
    }
    if (!force && beforeSelectHandler?.(tab._state, tab) === false) return false;
    captureCurrent();
    activeId = tab._state.id;
    syncSelected(tab);
    if (restore) restoreHandler?.(tab._state.snapshot);
    selectHandler?.(tab._state, tab);
    hideTooltip();
    notifyStateChange();
    return true;
  }

  const entranceProperties = ["flex-basis", "width", "padding-left", "padding-right", "opacity", "translate", "margin-left"];

  function prepareEntrance(tab, gap) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    // Pin the new slot to zero before it is connected. Setting this after
    // insertion lets a layout read in the same task expose the final slot to
    // the next paint on slower frames.
    tab.classList.add("is-entering");
    Object.assign(tab.style, {
      flexBasis: "0px",
      width: "0px",
      paddingLeft: "0px",
      paddingRight: "0px",
      marginLeft: `-${gap}px`,
      opacity: "0",
      translate: "-4px 0"
    });
    return true;
  }

  function animateIn(tab, width, siblings, prepared, gap) {
    if (!prepared) {
      for (const sibling of siblings) sibling.classList.remove("is-resizing");
      return;
    }
    // Commit the zero-width starting point before the first rendered frame.
    tab.getBoundingClientRect();
    // Animate the flex slot as well as the visual width. The strip and the Add
    // button then move continuously instead of snapping by one tab slot.
    const animation = tab.animate(
      [
        {flexBasis: "0px", width: "0px", paddingLeft: "0px", paddingRight: "0px", marginLeft: `-${gap}px`, opacity: 0, translate: "-4px 0"},
        {flexBasis: width, width, paddingLeft: "14px", paddingRight: "14px", marginLeft: "0px", opacity: 1, translate: "0 0"}
      ],
      {duration: motionDuration("--wd-motion-tab-in"), easing: motionEasing("--wd-ease-tab-in")}
    );
    // The WAAPI keyframes now own the zero start; dropping the inline pins at
    // the same style change keeps the final slot from being transitioned in.
    for (const property of entranceProperties) tab.style.removeProperty(property);
    animation.finished.catch(() => {}).finally(() => {
      tab.classList.remove("is-entering");
      for (const sibling of siblings) sibling.classList.remove("is-resizing");
    });
  }

  function add(state) {
    const siblings = [...tabs];
    const tab = build(state);
    // Resolve the slot for the post-insertion count before the tab enters the
    // document. Otherwise the browser paints one frame at the old average and
    // the entrance animation starts from the wrong width.
    const {gap, width: slotWidth} = resolveTabWidth(tabs.length + 1);
    const width = widthsFrozen ? frozenTabWidth : `${slotWidth}px`;
    const prepared = prepareEntrance(tab, gap);
    // Suspend sibling width transitions before layout publishes the new slot.
    for (const sibling of siblings) sibling.classList.add("is-resizing");
    tabs.push(tab);
    list.insertBefore(tab, frozenSpacer);
    layout();
    animateIn(tab, width, siblings, prepared, gap);
    activate(tab, {restore: Boolean(state.snapshot)});
    scheduleLayout();
    notifyStateChange();
    return tab;
  }

  // Restore a saved workspace in one pass. This skips entrance animations and
  // page selection; the page layer renders the active URL after rebuild.
  function hydrate(states, preferredActiveId = null) {
    if (tabs.length || !Array.isArray(states) || !states.length) return false;
    tabs = states.map(build);
    for (const tab of tabs) list.insertBefore(tab, frozenSpacer);
    layout();
    const target = tabs.find(tab => tab._state.id === preferredActiveId) || tabs[0];
    activeId = target._state.id;
    syncSelected(target);
    scheduleLayout();
    notifyStateChange();
    return true;
  }

  function closeTab(tab, {notify = true, force = false} = {}) {
    if (!tab || closing.has(tab)) return false;
    if (tabs.length <= 1) return false;
    if (!force && beforeCloseHandler?.(tab._state, tab) === false) return false;
    closing.add(tab);
    const index = tabs.indexOf(tab);
    if (index < 0) return false;
    const wasActive = tab._state.id === activeId;
    const wasOverflowing = list.classList.contains("is-overflowing");
    if (wasActive) captureCurrent();
    const next = tabs[index + 1] || tabs[index - 1] || null;
    const focusWasInside = tab.contains(document.activeElement);

    const finish = () => {
      const previousScrollLeft = widthsFrozen ? frozenScrollLeft : list.scrollLeft;
      if (tooltipTab === tab) hideTooltip();
      tab.remove();
      tabs = tabs.filter(item => item !== tab);
      if (widthsFrozen) applyFrozenLayout();
      // Removing a tab can clamp scrollLeft synchronously when content width
      // changes. Restore it after the reduced strip has measured.
      if (wasOverflowing || widthsFrozen) {
        list.scrollLeft = previousScrollLeft;
        requestAnimationFrame(() => {
          if (!list.isConnected) return;
          list.scrollLeft = Math.min(previousScrollLeft, Math.max(0, list.scrollWidth - list.clientWidth));
        });
      }
      if (wasActive) {
        activeId = null;
        if (next) {
          activate(next, {force: true});
          if (focusWasInside) next.focus();
        } else {
          emptyHandler?.();
        }
      }
      unmountHandler?.(tab, tab._state);
      if (notify) closeHandler?.(tab._state, tab);
      syncSelected(tabs.find(item => item._state.id === activeId) || null);
      if (widthsFrozen) applyFrozenLayout();
      scheduleLayout();
      notifyStateChange();
    };

    // While the pointer stays in the strip, lock every remaining tab to its
    // current slot. The next close button then lands under the pointer, so
    // users can keep clicking without chasing a reflowed tab. Full-width tabs
    // keep the normal closing animation.
    const tabWidth = parseFloat(getComputedStyle(tab).width) || MAX_TAB_WIDTH;
    if (pointerInsideList && (wasOverflowing || tabWidth < MAX_TAB_WIDTH - 0.5)) {
      freezeWidths();
      // A shrinking scroll range would clamp scrollLeft and shift every tab.
      // Keep the removed slot at the tail only while the pointer is inside.
      if (wasOverflowing) reserveFrozenSlot(tab);
      finish();
      return true;
    }
    tab.inert = true;
    // The readable minimum width must not clamp the closing slot, and the
    // following gap has to collapse with it. Otherwise the tab stalls at 58px
    // and the strip jumps when the node is finally removed.
    tab.classList.add("is-closing");
    const from = getComputedStyle(tab).width;
    const gap = parseFloat(getComputedStyle(list).gap) || 5;
    tab.animate(
      [
        {flexBasis: from, width: from, paddingLeft: "14px", paddingRight: "14px", marginRight: "0px", opacity: 1, translate: "0 0"},
        {flexBasis: "0px", width: "0px", paddingLeft: "0px", paddingRight: "0px", marginRight: -gap + "px", opacity: 0, translate: "-5px 0"}
      ],
      {duration: motionDuration("--wd-motion-tab-close"), easing: motionEasing("--wd-ease-hover-out"), fill: "forwards"}
    ).finished.then(finish).catch(finish);
    return true;
  }

  function find(route){return tabs.find(tab=>tab._state.route===route)||null}

  function swapTabContent(tab, next) {
    const label = labelOf(tab);
    const oldIcon = tab.querySelector(".workspace-tab-icon");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const commit = () => {
      label.textContent = next.title;
      const newIcon = next.iconFile ? createRouteIcon(next.iconFile) : createHomeIcon();
      if (oldIcon) oldIcon.replaceWith(newIcon);
      else tab.prepend(newIcon);
      if (!reduced) {
        const timing = {duration: motionDuration("--wd-motion-tab-out"), easing: motionEasing("--wd-ease-tab-in")};
        newIcon.animate([{opacity: 0, translate: "0 2px"}, {opacity: 1, translate: "0 0"}], timing).finished.catch(() => {});
        label.animate([{opacity: 0, translate: "0 2px"}, {opacity: 1, translate: "0 0"}], timing).finished.catch(() => {});
      }
      updateOverflow(tab);
      refreshTooltip(tab);
    };
    if (reduced) {
      commit();
      return;
    }
    // A token prevents an older route change from overwriting the latest one
    // when the user clicks quickly through the sidebar.
    const token = (tab._contentToken || 0) + 1;
    tab._contentToken = token;
    const timing = {duration: motionDuration("--wd-motion-tab-swap"), easing: motionEasing("--wd-ease-tab-swap-out")};
    const outgoing = [label.animate([{opacity: 1}, {opacity: 0}], timing)];
    if (oldIcon) outgoing.push(oldIcon.animate([{opacity: 1}, {opacity: 0}], timing));
    Promise.all(outgoing.map(animation => animation.finished.catch(() => {}))).then(() => {
      if (token !== tab._contentToken || !tab.isConnected) return;
      for (const animation of outgoing) animation.cancel();
      commit();
    });
  }

  function update(tab, changes) {
    if (!tab || !changes) return;
    const next = {...tab._state, ...changes};
    next.title = titleOf(next);
    // Detail routes keep the Plants label and icon while only the URL params
    // change. Do not replay the tab's swap animation when visible content is
    // unchanged; route surfaces still receive their own `show(params)`.
    const contentChanged = next.title !== tab._state.title || next.iconFile !== tab._state.iconFile;
    tab._state = next;
    tab.dataset.kind = next.kind || "";
    tab.dataset.route = next.route || "";
    tab.querySelector(".workspace-tab-close").setAttribute("aria-label", `Close ${next.fullTitle || next.title} tab`);
    // A tab keeps one stable accessible name while its route surfaces swap.
    if (tab.dataset.kind === "home") tab.setAttribute("aria-label", "Home tab");
    else if (next.kind === "home") tab.removeAttribute("aria-label");
    else tab.setAttribute("aria-label", `${next.fullTitle || next.title} tab`);
    if (contentChanged) swapTabContent(tab, next);
    scheduleLayout();
    notifyStateChange();
  }

  function updateTitle(tab, title, {fullTitle = title} = {}) {
    if (!tab) return;
    const capped = capTitle(title);
    if (!capped) return;
    tab._state = {...tab._state, title: capped, fullTitle};
    labelOf(tab).textContent = capped;
    tab.querySelector(".workspace-tab-close").setAttribute("aria-label", `Close ${fullTitle || capped} tab`);
    updateOverflow(tab);
    refreshTooltip(tab);
    notifyStateChange();
  }

  list.addEventListener("pointerenter", () => { pointerInsideList = true; });
  list.addEventListener("pointerleave", () => {
    if (dragState?.started) return;
    pointerInsideList = false;
    releaseFrozenWidths();
  });
  addEventListener("resize", scheduleLayout, {passive: true});
  const onTooltipViewportChange = () => scheduleTooltip();
  const tooltipScrollOptions = {capture: true, passive: true};
  document.addEventListener("scroll", onTooltipViewportChange, tooltipScrollOptions);
  addEventListener("resize", onTooltipViewportChange, {passive: true});
  visualViewport?.addEventListener("resize", onTooltipViewportChange);
  visualViewport?.addEventListener("scroll", onTooltipViewportChange);
  return {
    add,
    hydrate,
    find,
    update,
    remove: (tab, options = {}) => closeTab(tab, options),
    closeActive: (options = {}) => closeTab(tabs.find(tab => tab._state.id === activeId), options),
    activate,
    move: (tab, index) => reorderTab(tab, index),
    updateTitle,
    layout,
    setGlass,
    captureCurrent,
    active: () => tabs.find(tab => tab._state.id === activeId),
    get activeId() { return activeId; },
    get tabs() { return [...tabs]; },
    set onSelect(handler) { selectHandler = handler; },
    set onBeforeSelect(handler) { beforeSelectHandler = handler; },
    set onBeforeClose(handler) { beforeCloseHandler = handler; },
    set onClose(handler) { closeHandler = handler; },
    set onMount(handler) { mountHandler = handler; },
    set onUnmount(handler) { unmountHandler = handler; },
    set captureState(handler) { captureHandler = handler ?? (() => null); },
    set restoreState(handler) { restoreHandler = handler ?? (() => null); },
    set onStateChange(handler) { stateChangeHandler = handler; },
    set onEmpty(handler) { emptyHandler = handler; },
    set mountTab(handler) { tabMountHandler = handler; },
    destroy() {
      clearTimeout(tooltipTimer);
      cancelAnimationFrame(resizeFrame);
      cancelAnimationFrame(tooltipFrame);
      cancelAnimationFrame(dragAutoScrollFrame);
      removeEventListener("resize", scheduleLayout);
      document.removeEventListener("scroll", onTooltipViewportChange, tooltipScrollOptions);
      removeEventListener("resize", onTooltipViewportChange);
      visualViewport?.removeEventListener("resize", onTooltipViewportChange);
      visualViewport?.removeEventListener("scroll", onTooltipViewportChange);
      hideTooltip();
      tooltip.remove();
      list.remove();
    }
  };
}
