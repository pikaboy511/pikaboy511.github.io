var hostName = 'com.questdiagnostics.chromenative.labelprinting';
var connected = false;
var port;
var lastTab;
var messageBuffer = '';

function connect() {
  port = chrome.runtime.connectNative(hostName);
  port.onMessage.addListener(onNativeMessage);
  port.onDisconnect.addListener(onDisconnected);
  connected = true;
}

chrome.runtime.onMessage.addListener(onFrontendMessage);

function onFrontendMessage(request, sender, sendResponse) {
  var tabId;
  if (sender.tab) {
    lastTab = tabId = sender.tab.id;
  }
  if (request.op === 'init') {
    sendResponse({
      success: true,
      message: 'Init request received, extension loaded'
    });
  } else if (request.op === 'qquRequest') {
    try {
      if (!connected) {
        connect();
      }
      request.data.tabId = tabId;
      port.postMessage(request.data);
      sendResponse({
        success: true,
        message: 'QQU request sent'
      });
    } catch (e) {
      sendResponse({
        success: false,
        message: 'Failed to send ' + e
      });
    }
  } else {
    sendResponse({});
  }
}

function onNativeMessage(message) {
  if (!message) {
    message = {
      success: false,
      commError: true,
      message: 'No response received from QQU host application. Is it installed?'
    };
  } else if (message.chunkNumber !== undefined) {
    if (message.chunkNumber == 0) {
      //base64 decode message.chunk
      messageBuffer = message.chunk;
      return;
    } else if (message.chunkNumber < message.chunkCount - 1) {
      messageBuffer += message.chunk;
      return;
    } else if (message.chunkNumber == message.chunkCount - 1) {
      messageBuffer += message.chunk;
      message = JSON.parse(atob(messageBuffer));
      messageBuffer = '';
    }
  }
  let tabId = message.tabId ?? lastTab;
  delete message.tabId;
  chrome.tabs.sendMessage(tabId, message, function (response) {
    if (chrome.runtime.lastError) {
      console.log(chrome.runtime.lastError);
    }
  });
}

function onDisconnected() {
  connected = false;
  var message = {
    success: false,
    commError: true,
    message: 'QQU host application disconnected'
  };
  chrome.tabs.sendMessage(lastTab, message, function (response) {
    if (chrome.runtime.lastError) {
      console.log(chrome.runtime.lastError);
    }
  });
}
