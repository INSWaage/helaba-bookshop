sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator"
], function (Controller, Filter, FilterOperator) {
  "use strict";

  return Controller.extend("demo.bookshop.controller.Catalog", {
    onSearch: function (event) {
      const title = event.getParameter("query").trim();
      const filters = title ? [new Filter("title", FilterOperator.Contains, title)] : [];
      this.byId("books").getBinding("items").filter(filters);
    },

    onRefresh: function () {
      this.byId("books").getBinding("items").refresh();
    },

    onDataRequested: function () {
      this.byId("loadError").setVisible(false);
      this.byId("books").setBusy(true);
    },

    onDataReceived: function (event) {
      this.byId("books").setBusy(false);
      this.byId("loadError").setVisible(Boolean(event.getParameter("error")));
    }
  });
});
