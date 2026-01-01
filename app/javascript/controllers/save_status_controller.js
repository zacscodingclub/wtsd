import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  connect() {
    this.canvas = document.querySelector("#canvas")
    if (!this.canvas) return

    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "data-save-status") {
          this.updateStatus()
        }
      }
    })

    this.observer.observe(this.canvas, { attributes: true })
    this.updateStatus()
  }

  disconnect() {
    if (this.observer) {
      this.observer.disconnect()
    }
  }

  updateStatus() {
    const status = this.canvas.dataset.saveStatus

    switch (status) {
      case "saving":
        this.element.textContent = "Saving..."
        this.element.className = "text-yellow-400 text-sm"
        break
      case "saved":
        this.element.textContent = "Saved"
        this.element.className = "text-green-400 text-sm"
        break
      case "error":
        this.element.textContent = "Error saving"
        this.element.className = "text-red-400 text-sm"
        break
      default:
        this.element.textContent = ""
        this.element.className = "text-gray-400 text-sm"
    }
  }
}
