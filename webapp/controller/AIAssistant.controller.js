sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.AIAssistant", {

    onInit: function () {
      this._oAIService = new AIService();
      this.getView().setModel(new JSONModel({
        messages: [
          { role: "ai", text: "Hi! I'm your AI Procurement Assistant. Ask me about vendors, delivery times, risk, approvals, spend, or invoices - try one of the suggestions below." }
        ]
      }), "chat");
    },

    onLiveChange: function () { /* reserved for future typing indicators */ },

    onSuggestionPress: function (oEvent) {
      var sText = oEvent.getSource().getText();
      this._sendMessage(sText);
    },

    onSend: function () {
      var oInput = this.byId("chatInput");
      var sText = oInput.getValue().trim();
      if (!sText) { return; }
      oInput.setValue("");
      this._sendMessage(sText);
    },

    _sendMessage: function (sText) {
      var oModel = this.getView().getModel("chat");
      var aMessages = oModel.getProperty("/messages");
      aMessages.push({ role: "user", text: sText });
      oModel.setProperty("/messages", aMessages);

      var oService = this.getOwnerComponent().getProcurementService();
      var sAnswer = this._oAIService.answerQuery(sText, {
        vendors: oService.getVendors(),
        purchaseRequests: oService.getPurchaseRequests(),
        invoices: oService.getInvoices()
      });

      aMessages.push({ role: "ai", text: sAnswer });
      oModel.setProperty("/messages", aMessages);

      this._scrollToBottom();
    },

    _scrollToBottom: function () {
      var oScroll = this.byId("chatScroll");
      setTimeout(function () {
        oScroll.scrollTo(0, 999999, 300);
      }, 100);
    }
  });
});
