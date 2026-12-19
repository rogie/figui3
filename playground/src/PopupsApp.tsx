import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ThemeToggle from "./components/ThemeToggle";
import { popupCases, type PopupCase } from "./data/popupCases";
import { useTheme } from "./hooks/useTheme";
import "./ComponentsApp.css";
import "./PopupsApp.css";

type Popup = HTMLDialogElement & {
  anchor: Element | { getBoundingClientRect(): DOMRect };
  showPopup(): void;
  hidePopup(): void;
  queueReposition(): void;
  markOwnedPointerInteraction(): void;
};

const number = (item: PopupCase) => String(popupCases.indexOf(item) + 1).padStart(3, "0");
const current = () => popupCases.find(item => item.id === location.hash.slice(1)) ?? popupCases[0];
const corners = ["Top left", "Top", "Top right", "Left", "Center", "Right", "Bottom left", "Bottom", "Bottom right"];
const zoomSteps = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

function Stage({ item }: { item: PopupCase }) {
  const stage = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const zoomControls = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const [size, setSize] = useState("");
  const [code, setCode] = useState(false);
  const [reset, setReset] = useState(0);
  const scale = useRef(1);
  const [zoom, setZoom] = useState(1);
  const getPopup = () => host.current?.querySelector<Popup>("#test-popup");

  function zoomTo(value: number, clientX?: number, clientY?: number) {
    const next = Math.min(4, Math.max(0.25, value));
    if (next === scale.current) return;
    const area = stage.current!;
    const handle = anchor.current!;
    const before = handle.getBoundingClientRect();
    const ratio = next / scale.current;
    // Pin the canvas point under the pointer, or the anchor center for buttons.
    const x = clientX ?? before.left + before.width / 2;
    const y = clientY ?? before.top + before.height / 2;
    area.style.setProperty("--canvas-zoom", String(next));
    const after = handle.getBoundingClientRect();
    area.scrollBy(after.left - x - (before.left - x) * ratio,
      after.top - y - (before.top - y) * ratio);
    scale.current = next;
    setZoom(next);
    // CSS transforms change the anchor's bounds without firing ResizeObserver.
    getPopup()?.queueReposition();
  }

  function stepZoom(direction: -1 | 0 | 1) {
    const steps = direction > 0 ? zoomSteps : [...zoomSteps].reverse();
    zoomTo(direction === 0 ? 1 : steps.find(step => (step - zoom) * direction > 0) ?? zoom);
  }

  useEffect(() => {
    const area = stage.current!;
    // Keep zoom buttons out of the popup's document-level outside press
    // handler. Native button clicks and keyboard activation still run.
    const keepOpen = (event: PointerEvent) => {
      const popup = getPopup();
      if (popup?.open && zoomControls.current?.contains(event.target as Node)) {
        popup.markOwnedPointerInteraction();
        event.stopPropagation();
      }
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      zoomTo(scale.current * Math.exp(-delta * 0.005), event.clientX, event.clientY);
    };
    // Safari delivers trackpad pinches as gesture events.
    let initialScale = 1;
    const gesture = (event: Event) => {
      event.preventDefault();
      const { clientX, clientY, scale: factor } = event as MouseEvent & { scale: number };
      if (event.type === "gesturestart") initialScale = scale.current;
      else zoomTo(initialScale * factor, clientX, clientY);
    };
    window.addEventListener("pointerdown", keepOpen, true);
    area.addEventListener("wheel", wheel, { passive: false });
    area.addEventListener("gesturestart", gesture);
    area.addEventListener("gesturechange", gesture);
    return () => {
      window.removeEventListener("pointerdown", keepOpen, true);
      area.removeEventListener("wheel", wheel);
      area.removeEventListener("gesturestart", gesture);
      area.removeEventListener("gesturechange", gesture);
    };
  }, []);

  function moveTo(index: number) {
    const area = stage.current!;
    const handle = anchor.current!;
    handle.style.transform = "";
    const rect = handle.getBoundingClientRect();
    area.scrollTo(
      handle.offsetLeft - 16 - (index % 3) / 2 * (area.clientWidth - rect.width - 32),
      handle.offsetTop - 16 - Math.floor(index / 3) / 2 * (area.clientHeight - rect.height - 32),
    );
    getPopup()?.showPopup();
  }

  useLayoutEffect(() => {
    const mount = host.current!;
    const handle = anchor.current!;
    const trigger = handle.querySelector("fig-button")!;
    zoomTo(1);
    mount.innerHTML = item.markup;
    const popup = getPopup()!;
    const report = () => {
      const open = popup.open;
      trigger.setAttribute("aria-expanded", String(open));
      setStatus(!open ? "Closed" : item.anchor === "viewport" ? "Viewport" :
        popup.style.left.includes("anchor(") ? "CSS anchor" : "JavaScript");
      if (open) setSize(`${popup.offsetWidth} × ${popup.offsetHeight} px`);
    };
    const changes = new MutationObserver(report);
    changes.observe(popup, { attributes: true, attributeFilter: ["open", "style"] });
    const resize = new ResizeObserver(report);
    resize.observe(popup);
    const area = stage.current!;
    let width = area.clientWidth;
    let height = area.clientHeight;
    const canvasResize = new ResizeObserver(() => {
      // Scroll offsets can already be clamped after a large resize.
      // Recenter only the changed axes without reopening a dismissed popup.
      if (width !== area.clientWidth) {
        area.scrollLeft = handle.offsetLeft + (handle.getBoundingClientRect().width - area.clientWidth) / 2;
      }
      if (height !== area.clientHeight) {
        area.scrollTop = handle.offsetTop + (handle.getBoundingClientRect().height - area.clientHeight) / 2;
      }
      width = area.clientWidth;
      height = area.clientHeight;
    });
    canvasResize.observe(area);
    // WebKit upgrades customized built-ins asynchronously.
    const frame = requestAnimationFrame(() => {
      if (item.anchor === "element") popup.anchor = trigger;
      if (item.anchor === "point") popup.anchor = {
        getBoundingClientRect() {
          const rect = trigger.getBoundingClientRect();
          return new DOMRect(rect.left, rect.bottom, 0, 0);
        },
      };
      moveTo(item.start ?? 4);
    });
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      resize.disconnect();
      canvasResize.disconnect();
      mount.replaceChildren();
    };
  }, [item, reset]);

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const el = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    const origin = new DOMMatrix(getComputedStyle(el).transform);
    el.onpointermove = e => {
      if (e.pointerId !== pointerId || !(e.buttons & 1)) return;
      const dx = e.clientX - clientX;
      const dy = e.clientY - clientY;
      if (!el.hasPointerCapture(pointerId)) {
        if (Math.hypot(dx, dy) < 3) return;
        el.setPointerCapture(pointerId);
      }
      el.style.transform = `translate(${origin.e + dx / scale.current}px, ${origin.f + dy / scale.current}px)`;
    };
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  }

  const button = (
    <fig-button id={item.anchor === "header" ? "opener" : "test-anchor"}
      aria-controls="test-popup" aria-haspopup="dialog"
      onClick={() => {
        const popup = getPopup();
        if (popup?.open) popup.hidePopup();
        else popup?.showPopup();
      }}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
        {[3,7,11].map(y => <g key={y}><circle cx="3" cy={y} r="1"/><circle cx="7" cy={y} r="1"/></g>)}
      </svg>
      {item.trigger ?? "Anchor"}
    </fig-button>
  );

  return (
    <section className="popup-workspace" aria-label="Popup preview">
      <div className="popup-toolbar">
        <div className="popup-caption">
          <span>{item.group}</span><span aria-hidden="true">/</span><h2>{item.name}</h2>
        </div>
        <div className="popup-tools">
          <div ref={zoomControls} className="popup-zoom" role="group" aria-label="Canvas zoom">
            <button aria-label="Zoom out" disabled={zoom <= 0.25} onClick={() => stepZoom(-1)}>−</button>
            <button aria-label="Reset zoom to 100%" title="Reset zoom" onClick={() => stepZoom(0)}>
              {Math.round(zoom * 100)}%
            </button>
            <button aria-label="Zoom in" disabled={zoom >= 4} onClick={() => stepZoom(1)}>+</button>
          </div>
          <button onClick={() => moveTo(4)} title="Center anchor and open popup">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
              <circle cx="8" cy="8" r="5"/><path d="M8 0v4m0 8v4M0 8h4m8 0h4"/><circle cx="8" cy="8" r="1"/>
            </svg>Center
          </button>
          <button aria-expanded={code} onClick={() => { setCode(!code); getPopup()?.showPopup(); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="m5 4-4 4 4 4m6-8 4 4-4 4M9 2 7 14"/>
            </svg>Markup
          </button>
        </div>
      </div>

      <div className="popup-preview">
        <div ref={stage} className="popup-scroll" tabIndex={0} aria-label="Scroll the anchor canvas"
          aria-keyshortcuts="+ - 0"
          onKeyDown={event => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.target !== event.currentTarget) return;
            if (event.key === "+" || event.key === "=") stepZoom(1);
            else if (event.key === "-") stepZoom(-1);
            else if (event.key === "0") stepZoom(0);
            else return;
            event.preventDefault();
          }}>
          <div className="popup-plane">
            <div ref={anchor} className="popup-anchor" onPointerDown={startDrag}>
              {item.anchor === "header" ?
                <fig-header id="test-anchor"><h3>Border</h3>{button}</fig-header> : button}
            </div>
          </div>
        </div>
        <div className="popup-pad" role="group" aria-label="Move anchor">
          {corners.map((name, index) => (
            <button key={name} title={name} aria-label={`Move anchor to ${name.toLowerCase()}`} onClick={() => moveTo(index)} />
          ))}
        </div>
        <div className="popup-guide">
          <span>Drag the anchor, scroll to pan, or pinch to zoom.</span> {item.hint}
        </div>
      </div>
      <div ref={host} className="popup-mount" />
      {code && <pre className="popup-source">{item.markup}</pre>}
      <div className="popup-stats">
        <strong data-engine={status} aria-live="polite">{status}</strong>
        {status !== "Closed" && <span>{size}</span>}
        {item.anchor !== "viewport" && <>
          <span>Position <b>{item.position}</b></span>
          <span>Offset <b>{item.offset}</b></span>
        </>}
        <span>Margin <b>{item.margin}</b></span>
        <span>Theme <b>{item.theme}</b></span>
        <button onClick={() => setReset(value => value + 1)}>Reset case</button>
      </div>
    </section>
  );
}

export default function PopupsApp() {
  const { isDark, setTheme } = useTheme();
  const [selected, setSelected] = useState(current);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sync = () => setSelected(current());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    list.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [selected, query]);

  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = popupCases.filter(item => {
    const text = `${number(item)} ${item.group} ${item.name} ${item.position} ${item.variant} ${item.theme} ${item.anchor}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
  const index = matches.indexOf(selected);
  function step(direction: number) {
    const from = index < 0 && direction < 0 ? 0 : index;
    location.hash = matches[(from + direction + matches.length) % matches.length].id;
  }

  return (
    <div className="popup-browser">
      <header className="popup-top">
        <div className="gallery-title">
          <span className="gallery-logo" aria-hidden="true"><i /><i /><i /><i /></span>
          <a href="/propskit">FigUI3</a><span>/</span><h1>Popup tests</h1>
        </div>
        <div className="popup-tools">
          <button disabled={!matches.length} aria-label="Previous case" onClick={() => step(-1)}>‹</button>
          <span>{number(selected)} / {popupCases.length}</span>
          <button disabled={!matches.length} aria-label="Next case" onClick={() => step(1)}>›</button>
          <ThemeToggle isDark={isDark} setTheme={setTheme} />
        </div>
      </header>
      <aside className="popup-cases">
        <fig-input-text type="search" placeholder="Search cases…" aria-label="Search cases"
          value={query} onInput={(event: React.FormEvent<HTMLElement>) =>
            setQuery((event.currentTarget as HTMLElement & { value: string }).value)}/>
        <div className="popup-list" ref={list}>
          {matches.map((item, i) => (
            <div key={item.id}>
              {item.group !== matches[i - 1]?.group && <h2>{item.group}</h2>}
              <a href={`#${item.id}`} aria-current={item === selected ? "page" : undefined}
                onClick={() => {
                  if (item === selected) document.querySelector<Popup>("#test-popup")?.showPopup();
                }}>
                <span>{number(item)}</span>{item.name}
              </a>
            </div>
          ))}
          {!matches.length && <p>No matching cases</p>}
        </div>
      </aside>
      <Stage key={selected.id} item={selected} />
    </div>
  );
}
