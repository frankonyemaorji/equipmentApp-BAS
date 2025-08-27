import Controller from "sap/fe/core/PageController";
import Button from "sap/m/Button";
import Wizard from "sap/m/Wizard";
import WizardStep from "sap/m/WizardStep";
import JSONModel from "sap/ui/model/json/JSONModel";
import Context from "sap/ui/model/odata/v4/Context";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";
import Event from "sap/ui/base/Event";
import MessageToast from "sap/m/MessageToast";
import Table from "sap/m/Table";
import UIComponent from "sap/ui/core/UIComponent";

export interface RefreshableTable extends Table {
    refresh(): void;
}

/**
 * @namespace sap.de.demo.equipmentapp.ext.view
 */
export default class TaskDetailsPage extends Controller {
    /**
     * Called when a controller is instantiated and its View controls (if available) are already created.
     */
    public onInit(): void {
        super.onInit();

        // Initialize UI model for controlling view state
        const uiModel = new JSONModel({
            isEditable: false,
            isDisplayMode: true,
            isBusy: false,
            showApplyButton: false // Controls when Apply button is visible
        });

        this.getView()?.setModel(uiModel, "ui");
    }

    private _onPatternMatched(): void {
        // Reset UI state when navigating to the page
        const uiModel = this.getView()?.getModel("ui") as JSONModel;
        if (uiModel) {
            uiModel.setProperty("/isEditable", false);
            uiModel.setProperty("/isDisplayMode", true);
            uiModel.setProperty("/showApplyButton", false);
        }
    }

    /**
     * Handle model context changes to update UI state
     */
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
                    // Show Apply button only when in edit mode (draft state)
                    uiModel.setProperty("/showApplyButton", isInEditMode);
                }
            }

        } catch (error) {
            console.error("Error in onModelContextChange:", error);
        }
    }

    /**
     * Reset wizard to first step
     */
    private resetWizard(): void {
        try {
            const wizard = this.byId("user-detail") as Wizard;
            const firstStep = this.byId("step1") as WizardStep;

            if (wizard && firstStep) {
                wizard.setCurrentStep(firstStep);
            }
        } catch (error) {
            console.warn("Wizard reset failed:", error);
        }
    }

    /**
     * Set busy state for the view
     */
    private setBusy(busy: boolean): void {
        const uiModel = this.getView()?.getModel("ui") as JSONModel;
        if (uiModel) {
            uiModel.setProperty("/isBusy", busy);
        }
    }

    /**
     * Handle Apply button press - applies changes to draft but doesn't save to DB
     * This follows RAP design patterns for draft-enabled entities
     */
    public async onApply(): Promise<void> {
        const view = this.getView();
        if (!view) return;

        const context = view.getBindingContext() as Context;
        if (!context) {
            MessageToast.show("No data context available");
            return;
        }

        try {
            this.setBusy(true);

            // For draft entities, we need to submit the batch to apply changes to draft
            // but not activate (save) the entity
            const model = context.getModel() as ODataModel;
            if (model && model.submitBatch) {
                await model.submitBatch("$auto");
                MessageToast.show("Changes applied to draft");
                
                // Reset UI state immediately after successful apply
                this._resetUIState();
                
                // Navigate back to parent using FCL-aware navigation
                this._navigateToParentFCL();
            }

        } catch (error) {
            console.error("Error applying changes:", error);
            MessageToast.show("Error applying changes. Please try again.");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Handle Cancel button press - discards local changes and navigates back
     */
    public async onCancel(): Promise<void> {
        try {
            this.setBusy(true);

            const context = this.getView()?.getBindingContext() as Context;
            if (context) {
                // Reset any pending changes on the context
                const model = context.getModel() as ODataModel;
                if (model && model.resetChanges) {
                    model.resetChanges();
                }
            }

            this.resetWizard();
            
            // Reset UI state
            this._resetUIState();
            
            MessageToast.show("Changes cancelled");
            
            // Navigate back to parent using FCL-aware navigation
            this._navigateToParentFCL();

        } catch (error) {
            console.error("Error cancelling changes:", error);
            MessageToast.show("Error cancelling changes");
        } finally {
            this.setBusy(false);
        }
    }

    /**
     * Reset UI state after apply/cancel operations
     */
    private _resetUIState(): void {
        const uiModel = this.getView()?.getModel("ui") as JSONModel;
        if (uiModel) {
            uiModel.setProperty("/isEditable", false);
            uiModel.setProperty("/isDisplayMode", true);
            uiModel.setProperty("/showApplyButton", false);
        }
    }

    /**
     * Navigate back to the parent Equipment Details page using FCL-aware navigation
     */
    private _navigateToParentFCL(): void {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            let equipmentKey: string | null = null;

            // Extract equipment key from current context
            if (context) {
                // Try different possible property paths for the equipment key
                equipmentKey = context.getProperty("EquipmentKey") || 
                              context.getProperty("up_EquipmentKey") ||
                              context.getProperty("Equipment/EquipmentKey") ||
                              context.getProperty("Equipment");

                // If context path includes the equipment key, extract it from the path
                if (!equipmentKey) {
                    const contextPath = context.getPath();
                    const equipmentMatch = contextPath.match(/Equipment\(([^)]+)\)/);
                    if (equipmentMatch) {
                        equipmentKey = equipmentMatch[1];
                    }
                }
            }

            // First try using the Extension API for FCL navigation
            const extensionAPI = this.getExtensionAPI();
            if (extensionAPI && extensionAPI.getRouting) {
                const routing = extensionAPI.getRouting();
                if (routing && routing.navigateToRoute && equipmentKey) {
                    // Navigate to the Equipment Details page
                    routing.navigateToRoute("EquipmentEquipmentDetailsPagePage", {
                        EquipmentKey: equipmentKey
                    });
                    return;
                }
            }

            // Fallback: Try router-based navigation
            const router = UIComponent.getRouterFor(this);
            if (router && equipmentKey) {
                // Navigate to Equipment Details page - FCL will automatically handle 
                // the transition from 3-column to 2-column layout
                router.navTo("EquipmentEquipmentDetailsPagePage", {
                    EquipmentKey: equipmentKey
                });
                return;
            }

            // If we couldn't get the equipment key, log error but still try to navigate
            if (!equipmentKey) {
                console.warn("Could not determine Equipment Key for navigation");
            }

            // Last resort: use browser history to go back one step
            // This should take us from Task Details back to Equipment Details
            window.history.back();

        } catch (error) {
            console.error("Error navigating to Equipment Details:", error);
            // Final fallback: browser back
            window.history.back();
        }
    }

    /**
     * Format criticality value to ValueState for ObjectStatus
     * Following the exact pattern from working Equipment Controller
     */
    public formatCriticality(criticality: number | string): any {
        const criticalityNum = typeof criticality === 'string' ? parseInt(criticality, 10) : criticality;

        switch (criticalityNum) {
            case 1:
                return "Error";
            case 2:
                return "Warning";
            case 3:
                return "Success";
            default:
                return "None";
        }
    }

    /**
     * Format criticality value to icon for ObjectStatus
     * Following the exact pattern from working Equipment Controller
     */
    public formatStatusIcon(criticality: number | string): string {
        const criticalityNum = typeof criticality === 'string' ? parseInt(criticality, 10) : criticality;

        switch (criticalityNum) {
            case 1:
                return "sap-icon://decline";
            case 2:
                return "sap-icon://warning";
            case 3:
                return "sap-icon://accept";
            default:
                return "sap-icon://status-inactive";
        }
    }

    /**
     * Format status text for better display
     */
    public formatStatusText(status: string | null | undefined): string {
        if (!status) {
            return "No Status";
        }

        // Handle common status values
        const statusLower = status.toLowerCase();
        switch (statusLower) {
            case "open":
                return "Open";
            case "inprogress":
            case "in_progress":
                return "In Progress";
            case "completed":
                return "Completed";
            case "cancelled":
                return "Cancelled";
            case "onhold":
            case "on_hold":
                return "On Hold";
            default:
                // Capitalize first letter
                return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
        }
    }

    /**
     * Handle refresh action
     */
    public onRefresh(): void {
        try {
            const context = this.getView()?.getBindingContext() as Context;
            if (context && context.refresh) {
                context.refresh();
                MessageToast.show("Task data refreshed");
            } else {
                console.warn("Context refresh not available");
            }
        } catch (error) {
            console.error("Error refreshing data:", error);
            MessageToast.show("Error refreshing data");
        }
    }

    /**
     * Called when the View has been rendered (so its HTML is part of the document).
     */
    public onAfterRendering(): void {
        // Trigger model context change to ensure proper state
        this.onModelContextChange();
    }
}