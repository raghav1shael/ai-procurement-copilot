sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "ai/procurement/copilot/formatter/Formatter",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, Formatter, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.Analytics", {
    formatter: Formatter,

    onInit: function () {
      this._oAIService = new AIService();
      this._oProcurementService = this.getOwnerComponent().getProcurementService();
      this._loadAnalytics();
    },

    _loadAnalytics: function () {
      var oService = this._oProcurementService;

      this.getView().setModel(new JSONModel(oService.getSpendByVendor()), "spendByVendor");

      var aVendors = oService.getVendors();
      var oRiskCounts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
      aVendors.forEach(function (v) { oRiskCounts[v.riskLevel] = (oRiskCounts[v.riskLevel] || 0) + 1; });
      var aRiskDistribution = Object.keys(oRiskCounts).map(function (k) { return { level: k, count: oRiskCounts[k] }; });
      this.getView().setModel(new JSONModel(aRiskDistribution), "riskDistribution");

      var aInvoices = oService.getInvoices();
      var aPurchaseRequests = oService.getPurchaseRequests();
      var aFlagged = this._oAIService.detectInvoiceIssues(aInvoices, aPurchaseRequests, aVendors);
      var aDisplay = aFlagged.map(function (inv) {
        return Object.assign({}, inv, {
          issuesText: inv.issues.length ? inv.issues.map(function (i) { return i.message; }).join(" | ") : "No issues detected"
        });
      });
      this.getView().setModel(new JSONModel(aDisplay), "invoiceRisk");
    }
  });
});
