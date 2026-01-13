import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["content"]
  static values = {
    key: String,
    side: { type: String, default: "left" }
  }

  connect() {
    const stored = localStorage.getItem(`panel-${this.keyValue}`)
    if (stored === "collapsed") {
      this.collapse(false)
    }
  }

  toggle() {
    if (this.element.dataset.collapsed === "true") {
      this.expand()
    } else {
      this.collapse(true)
    }
  }

  collapse(save = true) {
    this.element.dataset.collapsed = "true"
    this.contentTarget.classList.add("hidden")
    this.element.classList.remove(this.sideValue === "left" ? "w-64" : "w-72")
    this.element.classList.add("w-10")
    if (save) {
      localStorage.setItem(`panel-${this.keyValue}`, "collapsed")
    }
  }

  expand() {
    this.element.dataset.collapsed = "false"
    this.contentTarget.classList.remove("hidden")
    this.element.classList.remove("w-10")
    this.element.classList.add(this.sideValue === "left" ? "w-64" : "w-72")
    localStorage.setItem(`panel-${this.keyValue}`, "expanded")
  }
}
