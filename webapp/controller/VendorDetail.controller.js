sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "ai/procurement/copilot/formatter/Formatter",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, Formatter, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.VendorDetail", {
    formatter: Formatter,

    onInit: function () {
      this._oAIService = new AIService();
      this.getOwnerComponent().getRouter().getRoute("vendorDetail").attachPatternMatched(this._onRouteMatched, this);
    },

    _onRouteMatched: function (oEvent) {
      var sVendorId = oEvent.getParameter("arguments").vendorId;
      var oVendor = this.getOwnerComponent().getProcurementService().getVendorById(sVendorId);

      if (!oVendor) { return; }

      var oDisplayVendor = Object.assign({}, oVendor, {
        certificationsText: oVendor.certifications.length ? oVendor.certifications.join(", ") : "None on file"
      });
      this.getView().setModel(new JSONModel(oDisplayVendor), "vendor");

      var oRiskResult = this._oAIService.computeVendorRiskScore(oVendor);
      var oRiskDisplay = {
        riskScore: oRiskResult.riskScore,
        riskLevel: oRiskResult.riskLevel,
        reasons: oRiskResult.reasons.map(function (r) { return { text: r }; })
      };
      this.getView().setModel(new JSONModel(oRiskDisplay), "riskAssessment");
    },

    onNavBack: function () {
      this.getOwnerComponent().getRouter().navTo("vendorList");
    }
  });
});
