sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/Device",
  "ai/procurement/copilot/model/models",
  "ai/procurement/copilot/service/ProcurementService"
], function (UIComponent, Device, models, ProcurementService) {
  "use strict";

  return UIComponent.extend("ai.procurement.copilot.Component", {
    metadata: { manifest: "json" },

    init: function () {
      // call the base component's init function
      UIComponent.prototype.init.apply(this, arguments);

      // set the device model
      this.setModel(models.createDeviceModel(), "device");

      // initialize the mock-data-backed procurement service and expose
      // its models globally on the component so any view can bind to them
      this._oProcurementService = new ProcurementService();
      this.setModel(this._oProcurementService.getPurchaseRequestsModel(), "purchaseRequests");
      this.setModel(this._oProcurementService.getVendorsModel(), "vendors");
      this.setModel(this._oProcurementService.getQuotationsModel(), "quotations");
      this.setModel(this._oProcurementService.getInvoicesModel(), "invoices");

      // enable routing
      this.getRouter().initialize();
    },

    /**
     * Provides the single shared ProcurementService instance to controllers,
     * so all screens read/write the same in-memory data.
     */
    getProcurementService: function () {
      return this._oProcurementService;
    }
  });
});
