var connected = false;
var requestEventName = "QUEST_UTILITIES_REQUEST";
var responseEventName = "QUEST_UTILITIES_RESPONSE";

function forwardMessageToFrontend(eventName, messageObject) {
  window.postMessage({
    eventName: eventName,
    data: messageObject
  }, window.location.origin);
}

function sendMessageToWorkerScript(message) {
  chrome.runtime.sendMessage({
    op: 'qquRequest',
    data: message
  }, function (response) {
    forwardMessageToFrontend('qquRequestSent', response);
  });
}

chrome.runtime.onMessage.addListener(
  function (request, sender, sendResponse) {
    if (request.ping) {
      sendResponse({
        pong: true
      });
    } else {
      forwardMessageToFrontend(responseEventName, request);
      sendResponse({});
    }
  });

function connect(callback) {
  chrome.runtime.sendMessage({
    op: 'init'
  }, function (response) {
    connected = (response.success === true);
    forwardMessageToFrontend('extensionLoaded', response);
    if (connected && callback) {
      callback();
    }
  });
}

function inspectAndSendtoWorkerScript(event) {
  if (event.data.type && (event.data.type === requestEventName)) {
    sendMessageToWorkerScript(event.data.obj);
  }
}

window.addEventListener('message', function (event) {
  // We only accept messages from ourselves
  if (event.source != window)
    return;
  if (!connected) {
    connect(() => {
      inspectAndSendtoWorkerScript(event);
    });
  } else {
    inspectAndSendtoWorkerScript(event);
  }
}, false);

connect();
