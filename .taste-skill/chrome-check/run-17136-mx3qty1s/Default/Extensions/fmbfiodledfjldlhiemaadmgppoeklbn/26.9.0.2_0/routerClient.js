/*
 * Copyright (c) 2015-2021 PolicyPak Software.  All rights reserved.
 */

var RoutingResult = {
    OtherBrowser: 0,
    Nothing: 1,
    ThisBrowser: 2,
    BlockedUrl: 3,
    RedirectUrl: 5
};

RouterClient = {};

RouterClient._enableConsole = true;

RouterClient._port = null;

RouterClient._requests = {};

RouterClient.initialize = function(callback) {
    if (this._port == null) {
        this._port = runtime.connectNative("com.policypak.ppbragent");
        this._port.onMessage.addListener(this._onMessage.bind(this));
        this._port.onDisconnect.addListener(this._onDisconnect.bind(this));

        if (callback)
            callback();
    }
};

RouterClient.uninitialize = function() {
    if (this._port != null) {
        this._port.disconnect();
        this._port = null;
    }
};

RouterClient.logTrace = function() {
    const formatted = this._format.apply(this, arguments);
    if (this._enableConsole)
        console.log(formatted);

    this._request("logTrace", { message: formatted });
};

RouterClient.logDebug = function() {
    const formatted = this._format.apply(this, arguments);
    if (this._enableConsole)
        console.log(formatted);

    this._request("logDebug", { message: formatted });
};

RouterClient.logWarning = function() {
    const formatted = this._format.apply(this, arguments);
    if (this._enableConsole)
        console.log(formatted);

    this._request("logWarning", { message: formatted });
};

RouterClient.logPrint = function() {
    const formatted = this._format.apply(this, arguments);
    if (this._enableConsole)
        console.log(formatted);

    this._request("logPrint", { message: formatted });
};

RouterClient.logError = function() {
    const formatted = this._format.apply(this, arguments);
    if (this._enableConsole)
        console.log(formatted);

    this._request("logError", { message: formatted });
};

RouterClient.getRoutingData = function(webRequestId, url, callback) {
    this._request(
        "route",
        { webRequestId: webRequestId, url: url },
        response => callback(response.routingResult, response.redirectUrl)
    );
};

RouterClient.getUrlSettings = function(url, callback) {
    this._request(
        "urlSettings",
        { url: url },
        (response) => callback(response)
    );
};

RouterClient.getRoutesConfiguration = function(callback) {
    this._request(
        "routesConfiguration",
        { },
        response => callback(response)
    );
};


RouterClient.getCseVersion = function(callback) {
    this._request(
        "cseVersion",
        { },
        response => callback(response)
    );
};

RouterClient._onMessage = function(message) {
    if (!message.requestId)
        return;

    const callback = this._requests[message.requestId];
    if (callback) {
        callback(message);
        delete this._requests[message.requestId];
    }
};

RouterClient._onDisconnect = function() {
    this._port = null;
};

RouterClient._format = function(format) {
    var args = Array.prototype.slice.call(arguments, 1);
    return format.replace(/{(\d+)}/g, (match, number) => this._prepareArgument(args[number]));
};

RouterClient._prepareArgument = function(arg) {
    if (!arg || !arg.length)
        return arg;

    return arg.replace(/%/g, "%%")
        .replace(/\\/g, "\\\\")
        .replace(/\"/g, "\\\"");
};

RouterClient._request = function(request, args, callback) {
    const requestId = RouterClient._createUUID();

    if (callback)
        this._requests[requestId] = callback;

    args.request = request;
    args.requestId = requestId;

    this._port.postMessage(args);
};

RouterClient._createUUID = function() {
   return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
   });
};