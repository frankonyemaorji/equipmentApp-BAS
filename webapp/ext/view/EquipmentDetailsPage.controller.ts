import Controller from "sap/fe/core/PageController";
import MessageToast from "sap/m/MessageToast";
import JSONModel from "sap/ui/model/json/JSONModel";
import Context from "sap/ui/model/odata/v4/Context";
import Wizard from "sap/m/Wizard";
import WizardStep from "sap/m/WizardStep";
import Event from "sap/ui/base/Event";
import Button from "sap/m/Button";
import Table from "sap/m/Table";
import UIComponent from "sap/ui/core/UIComponent";



export interface RefreshableTable extends Table {
    refresh(): void;
}

/**
 * @namespace sap.de.demo.equipmentapp.ext.view
 */
export default class EquipmentDetailsPage extends Controller {

    /**
     * Called when a controller is instantiated and its View controls (if available) are already created.
     * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
     * @memberOf sap.de.demo.equipmentapp.ext.view.EquipmentDetailsPage
     */
    public onInit(): void {
        super.onInit();

        const uiModel = new JSONModel({
            isEditable: false,
            isDisplayMode: true,
            editEnabled: true
        });

        this.getView()?.setModel(uiModel, "ui");

        // Listen for routing events to handle context changes
        const router = UIComponent.getRouterFor(this);
        if (router) {
            router.getRoute("EquipmentDetails")?.attachPatternMatched(this._onPatternMatched, this);
        }
    }

    private _onPatternMatched(): void {
        // Reset UI state when navigating to the page
        const uiModel = this.getView()?.getModel("ui") as JSONModel;
        if (uiModel) {
            uiModel.setProperty("/isEditable", false)
            uiModel.setProperty("/isDisplayMode", true)
        }
    }

    public async onModelContextChange(): Promise<void> {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            if (!context) {
                return;
            }

            // Wait for context to be ready
            await context.created();

            const isActiveEntity = await context.requestProperty("IsActiveEntity");
            const hasActiveEntity = await context.requestProperty("HasActiveEntity");

            if (isActiveEntity !== undefined) {
                const uiModel = this.getView()?.getModel("ui") as JSONModel;
                if (uiModel) {
                    // Set edit mode on draft state
                    const isInEditMode = !isActiveEntity;
                    uiModel.setProperty("/isEditable", isInEditMode);
                    uiModel.setProperty("/isDisplayMode", !isInEditMode);
                    uiModel.setProperty("/editEnabled", isActiveEntity && !hasActiveEntity);
                }
            }

        } catch (error) {
            console.error("Error in onModelContextChange:", error);
        }
    }

    public async onSave(): Promise<void> {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            if (!context) {
                MessageToast.show("No context found for saving");
                return;
            }

            // Use the EditFlow API properly
            await this.getExtensionAPI().getEditFlow().saveDocument(context);
            MessageToast.show("User saved successfully");

            // The UI state will be updated through onModelContextChange
            // when the context changes from draft to active
            
        } catch (error) {
            console.error("Error saving:", error);
            MessageToast.show("Failed to save user");
        }
    }

    public async onDiscard(event: Event): Promise<void> {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            if (!context) {
                MessageToast.show("No context found");
                return;
            }

            const isActiveEntity = await context.requestProperty("IsActiveEntity");
            const isCreate = !isActiveEntity && !(await context.requestProperty("HasActiveEntity"));

            await this.getExtensionAPI().getEditFlow().cancelDocument(context, {
                control: event.getSource() as Button,
            });

            this.resetWizard();

            if (isCreate) {
                const router = UIComponent.getRouterFor(this);
                if (router) {
                    router.navTo("usersList");
                } else {
                    console.error("Router not found for navigation.");
                }
                MessageToast.show("New user creation discarded.");
            } else {
                MessageToast.show("Changes discarded.");
                // The UI state will be updated through onModelContextChange
            }
        } catch (error) {
            console.error("Error discarding changes:", error);
            MessageToast.show("Failed to discard changes");
        }
    }


    public async onEditPress(): Promise<void> {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            if (!context) {
                MessageToast.show("No context found for editing");
                return;
            }

            // Use the EditFlow API to properly enter edit mode
            await this.getExtensionAPI().getEditFlow().editDocument(context);
            MessageToast.show("Edit mode enabled");

            // The UI state will be updated through onModelContextChange
            // when the context changes to draft mode
            
        } catch (error) {
            console.error("Error entering edit mode:", error);
            MessageToast.show("Failed to enter edit mode");
        }
    }

    private resetWizard(): void {
        const wizard = this.byId("user-detail") as Wizard;
        const firstStep = this.byId("step1") as WizardStep;
        if (wizard && firstStep) {
            wizard.discardProgress(firstStep, false);
            wizard.setCurrentStep(firstStep);
        }
    }

    /**
     * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
     * (NOT before the first rendering! onInit() is used for that one!).
     * @memberOf sap.de.demo.equipmentapp.ext.view.EquipmentDetailsPage
     */
    // public  onBeforeRendering(): void {
    //
    //  }

    /**
     * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
     * This hook is the same one that SAPUI5 controls get after being rendered.
     * @memberOf sap.de.demo.equipmentapp.ext.view.EquipmentDetailsPage
     */
    public  onAfterRendering(): void {
        // Trigger model context change to ensure proper state
        this.onModelContextChange();
     }

    /**
     * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
     * @memberOf sap.de.demo.equipmentapp.ext.view.EquipmentDetailsPage
     */
    // public onExit(): void {
    //
    //  }
}