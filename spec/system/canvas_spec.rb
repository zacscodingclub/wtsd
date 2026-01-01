require "rails_helper"

RSpec.describe "Canvas", type: :system do
  let(:template) { create(:template) }

  describe "adding components from sidebar" do
    it "adds a schedule component when dragged to canvas" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      schedule_item = find("[data-component-type='schedule']")

      # Drag schedule from sidebar to canvas
      schedule_item.drag_to(canvas)

      # Component should appear on canvas
      expect(canvas).to have_css("[data-component-id]", count: 1)

      # Wait for save to complete
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Component should be saved to database
      template.reload
      expect(template.components.length).to eq(1)
      expect(template.components.first["type"]).to eq("schedule")
    end

    it "adds a task_list component when dragged to canvas" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      task_list_item = find("[data-component-type='task_list']")

      task_list_item.drag_to(canvas)

      expect(canvas).to have_css("[data-component-id]", count: 1)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components.first["type"]).to eq("task_list")
    end

    it "adds a notes component when dragged to canvas" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      notes_item = find("[data-component-type='notes']")

      notes_item.drag_to(canvas)

      expect(canvas).to have_css("[data-component-id]", count: 1)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components.first["type"]).to eq("notes")
    end
  end
end
