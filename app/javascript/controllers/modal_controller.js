import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["dialog", "backdrop"]

  connect() {
    this.boundKeydown = this.handleKeydown.bind(this)
  }

  disconnect() {
    document.removeEventListener("keydown", this.boundKeydown)
  }

  open() {
    this.element.classList.remove("hidden")
    document.addEventListener("keydown", this.boundKeydown)

    // Focus first focusable element in the dialog
    requestAnimationFrame(() => {
      const focusable = this.dialogTarget.querySelector(
        'input:not([type="hidden"]), button, textarea, select, [tabindex]:not([tabindex="-1"])'
      )
      if (focusable) {
        focusable.focus()
      }
    })
  }

  close() {
    this.element.classList.add("hidden")
    document.removeEventListener("keydown", this.boundKeydown)
  }

  backdropClick(event) {
    // Only close if clicking the backdrop itself, not the dialog content
    if (event.target === this.backdropTarget) {
      this.close()
    }
  }

  handleKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault()
      this.close()
    }
  }
}
