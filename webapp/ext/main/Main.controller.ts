import Controller from "sap/fe/core/PageController";
import { table } from "sap/m/library";
import MessageToast from "sap/m/MessageToast";
import Table from "sap/m/Table";
import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import Context from "sap/ui/model/odata/v4/Context";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";

/**
 * @namespace sap.de.demo.equipmentapp.ext.main
 */
export default class Main extends Controller {

    /**
     * Called when a controller is instantiated and its View controls (if available) are already created.
     * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
     * @memberOf sap.de.demo.equipmentapp.ext.main.Main
     */
    public onInit(): void {
        super.onInit();

        const viewModel = new JSONModel({
            tableReadOnly: true,
            editMode: false
        });
        this.getView()?.setModel(viewModel, "ui");

        this.initializeModel().catch((error) => {
            console.error("Model initialization failed:", error);
        });

        // Listen for route matched events to refresh table
        const router = UIComponent.getRouterFor(this);
        if (router) {
            router.getRoute("main")?.attachPatternMatched(this._onRouteMatched, this);
        }
    }

    private _onRouteMatched(): void {
        // Refresh table when navigating back to main page
        setTimeout(() => {
            this.refreshTable();
        }, 100); // Small delay to ensure view is rendered
    }

    private async initializeModel(): Promise<void> {
        try {
            const oModel = this.getView()?.getModel() as ODataModel;
            if (oModel) {
                // Ensure model is ready and binding is established
                const listBinding = oModel.bindList("/Equipment");
                await listBinding.requestContexts(0, 1);
            }
        } catch (error) {
            console.error("Error initializing model:", error);
            MessageToast.show("Error initializing data model");
        }
    }

    public onSelectionChange(): void {
        const table = this.byId("table") as any;
        if (table) {
            const selectedContexts = table.getSelectedContexts();
            const viewModel = this.getView()?.getModel("ui") as JSONModel;
            if (viewModel) {
                viewModel.setProperty("/hasSelection", selectedContexts && selectedContexts.length > 0);
            }
        }
    }

    private refreshTable(): void {
        try {
            const table = this.byId("table") as any; // macros:Table type
            if (table) {
                // For macros:Table, we need to access the inner table
                const innerTable = table.getContent ? table.getContent()[0] : table;
                if (innerTable) {
                    const binding = innerTable.getBinding("items") || innerTable.getBinding("rows");
                    if (binding) {
                        binding.refresh();
                        console.log("Table refreshed successfully");
                    } else {
                        // Alternative: refresh the entire model
                        const oModel = this.getView()?.getModel();
                        if (oModel) {
                            oModel.refresh();
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Error refreshing table:", error);
        }
    }


    /**
   * Create a new user using EditFlow API
   * @memberOf userequipmentapp.ext.main.Main
   */
    public async onCreate(): Promise<void> {
        try {
            // Use the proper EditFlow API for creating documents
            await this.getExtensionAPI()
                .getEditFlow()
                .createDocument("/Equipment", {
                    creationMode: "NewPage"
                });

            MessageToast.show("Navigating to create new user");
        } catch (error) {
            console.error("Error creating new user:", error);
            MessageToast.show("Error creating new user");
        }
    }


    /**
     * Delete selected users using EditFlow API
     * @memberOf userequipmentapp.ext.main.Main
     */
    public async onDelete(): Promise<void> {
        try {
            const table = this.byId("table") as any;
            if (!table) {
                MessageToast.show("Table not found");
                return;
            }

            const selectedContexts = table.getSelectedContexts() as Context[];

            if (!selectedContexts || selectedContexts.length === 0) {
                MessageToast.show("Please select a user to delete");
                return;
            }

            // Delete each selected context
            for (const context of selectedContexts) {
                await this.getExtensionAPI().getEditFlow().deleteDocument(context, {
                    title: "Delete User",
                    description: "Are you sure you want to delete this user?"
                });
            }

            MessageToast.show("User(s) deleted successfully");
            this.refreshTable();

        } catch (error) {
            console.error("Error deleting user:", error);
            MessageToast.show("Error deleting user");
        }
    }

    /**
     * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
     * (NOT before the first rendering! onInit() is used for that one!).
     * @memberOf sap.de.demo.equipmentapp.ext.main.Main
     */
    // public  onBeforeRendering(): void {
    //
    //  }

    /**
     * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
     * This hook is the same one that SAPUI5 controls get after being rendered.
     * @memberOf sap.de.demo.equipmentapp.ext.main.Main
     */
    public onAfterRendering(): void {
        // Refresh table when returning to the main page
        this.refreshTable();
    }

    /**
     * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
     * @memberOf sap.de.demo.equipmentapp.ext.main.Main
     */
    // public onExit(): void {
    //
    //  }
}