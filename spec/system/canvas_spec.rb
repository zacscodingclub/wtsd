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

  describe "moving components on canvas" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "test-component-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "updates component position when dragged" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='test-component-1']")
      original_left = component.style("left")

      # Drag component to the right using Selenium actions
      page.driver.browser.action
        .click_and_hold(component.native)
        .move_by(100, 0)
        .release
        .perform

      # Wait for save
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Position should have changed
      new_left = find("[data-component-id='test-component-1']").style("left")
      expect(new_left).not_to eq(original_left)

      # Database should be updated
      template_with_component.reload
      new_x = template_with_component.components.first["position"]["x"]
      expect(new_x).to be > 10
    end
  end

  describe "resizing components" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "resize-test-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "updates component size when resized from edge" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='resize-test-1']")
      original_width = component.style("width")

      # Get element bounds to find the right edge
      rect = page.evaluate_script("document.querySelector('[data-component-id=\"resize-test-1\"]').getBoundingClientRect()")
      right_edge_x = rect["right"].to_i - 2
      center_y = (rect["top"] + rect["height"] / 2).to_i

      # Resize from right edge using Selenium actions
      page.driver.browser.action
        .move_to_location(right_edge_x, center_y)
        .click_and_hold
        .move_by(50, 0)
        .release
        .perform

      # Wait for save
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Size should have changed
      new_width = find("[data-component-id='resize-test-1']").style("width")
      expect(new_width).not_to eq(original_width)

      # Database should be updated
      template_with_component.reload
      new_width_value = template_with_component.components.first["size"]["width"]
      expect(new_width_value).to be > 30
    end
  end

  describe "component type rendering" do
    it "renders schedule component with time slots" do
      template = create(:template, components: [
        {
          "id" => "schedule-render-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 50 },
          "config" => { "start_time" => "09:00", "end_time" => "12:00", "interval" => 60 }
        }
      ])

      visit edit_template_path(template)

      component = find("[data-component-id='schedule-render-1']")
      expect(component).to have_content("09:00")
      expect(component).to have_content("10:00")
      expect(component).to have_content("11:00")
    end

    it "renders task_list component with checkboxes" do
      template = create(:template, components: [
        {
          "id" => "tasklist-render-1",
          "type" => "task_list",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "Tasks" }
        }
      ])

      visit edit_template_path(template)

      component = find("[data-component-id='tasklist-render-1']")
      expect(component).to have_content("Tasks")
      expect(component).to have_css("[data-checkbox]", count: 3)
    end

    it "renders notes component with lines" do
      template = create(:template, components: [
        {
          "id" => "notes-render-1",
          "type" => "notes",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "line_style" => "lined", "title" => "Notes" }
        }
      ])

      visit edit_template_path(template)

      component = find("[data-component-id='notes-render-1']")
      expect(component).to have_content("Notes")
      expect(component).to have_css("[data-line]", minimum: 1)
    end
  end

  describe "save status indicator" do
    let(:template) { create(:template) }

    it "shows saving indicator during save" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      find("[data-component-type='schedule']").drag_to(canvas)

      # Should show saving status (may be brief)
      expect(page).to have_css("#save-status")
    end

    it "shows saved indicator after successful save" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      find("[data-component-type='schedule']").drag_to(canvas)

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)
      expect(page).to have_css("#save-status", text: "Saved")
    end
  end

  describe "undo/redo" do
    let(:template) { create(:template) }

    it "undoes the last action with Ctrl+Z" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      find("[data-component-type='schedule']").drag_to(canvas)

      expect(canvas).to have_css("[data-component-id]", count: 1)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Undo
      page.driver.browser.action.key_down(:control).send_keys("z").key_up(:control).perform

      expect(canvas).not_to have_css("[data-component-id]")
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components).to be_empty
    end

    it "redoes an undone action with Ctrl+Shift+Z" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      find("[data-component-type='schedule']").drag_to(canvas)

      expect(canvas).to have_css("[data-component-id]", count: 1)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Undo
      page.driver.browser.action.key_down(:control).send_keys("z").key_up(:control).perform
      expect(canvas).not_to have_css("[data-component-id]")

      # Redo
      page.driver.browser.action.key_down(:control).key_down(:shift).send_keys("z").key_up(:shift).key_up(:control).perform

      expect(canvas).to have_css("[data-component-id]", count: 1)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components.length).to eq(1)
    end
  end

  describe "properties panel" do
    let(:template_with_schedule) do
      create(:template, components: [
        {
          "id" => "props-schedule-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 50 },
          "config" => { "start_time" => "09:00", "end_time" => "17:00", "interval" => 60 }
        }
      ])
    end

    it "shows component properties when selected" do
      visit edit_template_path(template_with_schedule)

      find("[data-component-id='props-schedule-1']").click

      within("#properties-panel") do
        expect(page).to have_field("start_time", with: "09:00")
        expect(page).to have_field("end_time", with: "17:00")
      end
    end

    it "updates component when property is changed" do
      visit edit_template_path(template_with_schedule)

      find("[data-component-id='props-schedule-1']").click

      within("#properties-panel") do
        fill_in "start_time", with: "08:00"
      end

      # Trigger blur to save
      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_schedule.reload
      expect(template_with_schedule.components.first["config"]["start_time"]).to eq("08:00")
    end
  end

  describe "selecting and deleting components" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "delete-test-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "selects component when clicked" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='delete-test-1']")
      component.click

      expect(page).to have_css("[data-component-id='delete-test-1'].ring-2")
    end

    it "deletes selected component when delete key pressed" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='delete-test-1']")
      component.click

      # Press delete key
      page.driver.browser.action.send_keys(:delete).perform

      # Component should be removed from canvas
      expect(page).not_to have_css("[data-component-id='delete-test-1']")

      # Wait for save
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Database should be updated
      template_with_component.reload
      expect(template_with_component.components).to be_empty
    end
  end
end
