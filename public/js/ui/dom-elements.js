export const text = (tag, value, cls) => {
    const el = document.createElement(tag);
    el.textContent = value;
    if (cls)
        el.className = cls;
    return el;
};

// Compare against the live DOM, not a cached value: other HUD paths may write it.
export function setTextIfChanged(el, value) {
    if (el.textContent !== String(value))
        el.textContent = value;
}
