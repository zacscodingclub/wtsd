import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["gridView", "listView", "gridButton", "listButton"]
  static values = { storageKey: { type: String, default: "templates-view-preference" } }

  connect() {
    this.restorePreference()
  }

  showGrid() {
    this.setView("grid")
  }

  showList() {
    this.setView("list")
  }

  setView(view) {
    // Update view visibility
    if (this.hasGridViewTarget && this.hasListViewTarget) {
      this.gridViewTarget.classList.toggle("hidden", view !== "grid")
      this.listViewTarget.classList.toggle("hidden", view !== "list")
    }

    // Update button styling
    this.updateButtonStates(view)

    // Persist preference
    this.savePreference(view)
  }

  updateButtonStates(activeView) {
    if (this.hasGridButtonTarget) {
      this.gridButtonTarget.classList.toggle("text-blue-600", activeView === "grid")
      this.gridButtonTarget.classList.toggle("text-gray-400", activeView !== "grid")
      this.gridButtonTarget.setAttribute("aria-pressed", activeView === "grid")
    }

    if (this.hasListButtonTarget) {
      this.listButtonTarget.classList.toggle("text-blue-600", activeView === "list")
      this.listButtonTarget.classList.toggle("text-gray-400", activeView !== "list")
      this.listButtonTarget.setAttribute("aria-pressed", activeView === "list")
    }
  }

  savePreference(view) {
    try {
      localStorage.setItem(this.storageKeyValue, view)
    } catch (e) {
      // localStorage may be unavailable (private browsing, etc.)
      console.warn("Could not save view preference:", e)
    }
  }

  restorePreference() {
    let savedView = "grid" // default
    try {
      const stored = localStorage.getItem(this.storageKeyValue)
      if (stored === "grid" || stored === "list") {
        savedView = stored
      }
    } catch (e) {
      // localStorage may be unavailable
      console.warn("Could not restore view preference:", e)
    }

    this.setView(savedView)
  }
}
