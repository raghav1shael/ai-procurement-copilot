sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "ai/procurement/copilot/formatter/Formatter",
  "sap/m/MessageToast",
  "sap/ui/core/Fragment"
], function (Controller, Formatter, MessageToast, Fragment) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.PurchaseRequestList", {
    formatter: Formatter,

    onCreatePress: function () {
      this.getOwnerComponent().getRouter().navTo("purchaseRequestCreate");
    },

    onRequestPress: function (oEvent) {
      var oCtx = oEvent.getSource().getBindingContext("purchaseRequests");
      var oData = oCtx.getObject();
      this._showDetailDialog(oData);
    },

    _showDetailDialog: function (oData) {
      var oView = this.getView();
      if (!this._pDialog) {
        this._pDialog = Fragment.load({
          id: oView.getId(),
          name: "ai.procurement.copilot.fragment.PurchaseRequestDetail",
          controller: this
        }).then(function (oDialog) {
          oView.addDependent(oDialog);
          return oDialog;
        });
      }
      this._pDialog.then(function (oDialog) {
        var oJSONModel = new sap.ui.model.json.JSONModel(oData);
        oDialog.setModel(oJSONModel, "detail");
        oDialog.open();
      });
    },

    onApprove: function () {
      this._updateStatus("Approved");
    },

    onReject: function () {
      this._updateStatus("Rejected");
    },

    _updateStatus: function (sStatus) {
      var oDialog = sap.ui.getCore().byId(this.getView().getId() + "--purchaseRequestDetailDialog");
      var oData = oDialog.getModel("detail").getData();
      this.getOwnerComponent().getProcurementService().updatePurchaseRequestStatus(oData.requestId, sStatus);
      MessageToast.show("Request " + oData.requestId + " " + sStatus.toLowerCase());
      oDialog.close();
    },

    onDialogClose: function () {
      sap.ui.getCore().byId(this.getView().getId() + "--purchaseRequestDetailDialog").close();
    }
  });
});
