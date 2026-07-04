sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.QuotationComparison", {

    onInit: function () {
      this._oAIService = new AIService();
      this._oProcurementService = this.getOwnerComponent().getProcurementService();

      // Only offer requests that actually have quotations attached
      var aQuotations = this._oProcurementService.getQuotations();
      var aRequestIds = Array.from(new Set(aQuotations.map(function (q) { return q.requestId; })));
      var aRequests = aRequestIds.map(function (id) {
        return this._oProcurementService.getPurchaseRequestById(id);
      }.bind(this)).filter(Boolean);

      this.getView().setModel(new JSONModel(aRequests), "requestsWithQuotes");
      this.getView().setModel(new JSONModel({ hasResult: false, summary: "", comparison: [], recommendedQuotationId: null }), "comparison");
    },

    onRequestChange: function (oEvent) {
      var sRequestId = oEvent.getParameter("selectedItem").getKey();
      var aQuotes = this._oProcurementService.getQuotationsByRequestId(sRequestId);
      var oResult = this._oAIService.summarizeQuotations(aQuotes);

      this.getView().getModel("comparison").setData({
        hasResult: true,
        summary: oResult.summary,
        comparison: oResult.comparison,
        recommendedQuotationId: oResult.recommendedQuotationId
      });
    }
  });
});
