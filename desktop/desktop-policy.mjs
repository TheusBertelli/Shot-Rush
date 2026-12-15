export function isPanelSender(event, contents, url) {
    return !!contents && event.sender === contents && !!event.senderFrame && event.senderFrame === contents.mainFrame && event.senderFrame.url === url;
}
// Entering a view on the current origin is not a server switch.
export function shouldChooseLan(mode, target, origin) {
    return false;
}
