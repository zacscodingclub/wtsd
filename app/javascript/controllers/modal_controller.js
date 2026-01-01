import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["dialog", "backdrop", "wrapper"]

  connect() {
    this.boundKeydown = this.handleKeydown.bind(this)
  }

  disconnect() {
    document.removeEventListener("keydown", this.boundKeydown)
  }

  open() {
    this.modalContainer.classList.remove("hidden")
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
    this.modalContainer.classList.add("hidden")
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

  // Use wrapper target if available, otherwise fall back to this.element
  // This allows the controller to wrap triggers and modal together
  get modalContainer() {
    return this.hasWrapperTarget ? this.wrapperTarget : this.element
  }
}
