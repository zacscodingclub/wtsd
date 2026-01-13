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

  describe "grid snapping" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "snap-test-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "snaps component position to physical unit grid when dragged" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='snap-test-1']")

      # Drag component by a small amount (not exactly on grid)
      page.driver.browser.action
        .click_and_hold(component.native)
        .move_by(37, 23)  # Arbitrary offset that won't land on grid
        .release
        .perform

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      position = template_with_component.components.first["position"]

      # Position should snap to physical unit increments (0.25" for letter paper)
      # For letter: X snap = 0.25/8.5*100 ≈ 2.94%, Y snap = 0.25/11*100 ≈ 2.27%
      grid_snap_x = (0.25 / 8.5) * 100
      grid_snap_y = (0.25 / 11.0) * 100

      # Check that position is a multiple of the grid snap (within floating point tolerance)
      expect((position["x"] % grid_snap_x).round(6)).to be < 0.001
      expect((position["y"] % grid_snap_y).round(6)).to be < 0.001
    end
  end

  describe "copy/paste components" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "copy-test-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "copies and pastes component with Ctrl+C and Ctrl+V" do
      visit edit_template_path(template_with_component)

      canvas = find("#canvas")
      component = find("[data-component-id='copy-test-1']")
      component.click

      # Copy
      page.driver.browser.action.key_down(:control).send_keys("c").key_up(:control).perform

      # Paste
      page.driver.browser.action.key_down(:control).send_keys("v").key_up(:control).perform

      # Should have 2 components now
      expect(canvas).to have_css("[data-component-id]", count: 2)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      expect(template_with_component.components.length).to eq(2)

      # Pasted component should be offset from original
      original = template_with_component.components.find { |c| c["id"] == "copy-test-1" }
      pasted = template_with_component.components.find { |c| c["id"] != "copy-test-1" }
      expect(pasted["position"]["x"]).to be > original["position"]["x"]
      expect(pasted["position"]["y"]).to be > original["position"]["y"]
    end

    it "duplicates component with Ctrl+D" do
      visit edit_template_path(template_with_component)

      canvas = find("#canvas")
      component = find("[data-component-id='copy-test-1']")
      component.click

      # Duplicate
      page.driver.browser.action.key_down(:control).send_keys("d").key_up(:control).perform

      expect(canvas).to have_css("[data-component-id]", count: 2)
      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      expect(template_with_component.components.length).to eq(2)
    end
  end

  describe "keyboard shortcuts" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "keyboard-test-1",
          "type" => "schedule",
          "position" => { "x" => 50, "y" => 50 },
          "size" => { "width" => 30, "height" => 20 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "nudges component with arrow keys" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='keyboard-test-1']")
      component.click

      original_position = template_with_component.components.first["position"].dup

      # Press arrow right
      page.driver.browser.action.send_keys(:arrow_right).perform

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      new_position = template_with_component.components.first["position"]
      expect(new_position["x"]).to be > original_position["x"]
    end

    it "nudges by fine amount (1%) with Shift+Arrow" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='keyboard-test-1']")
      component.click

      original_position = template_with_component.components.first["position"].dup

      # Press Shift+Arrow right for fine 1% nudge
      page.driver.browser.action.key_down(:shift).send_keys(:arrow_right).key_up(:shift).perform

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      new_position = template_with_component.components.first["position"]
      # Should move by 1% for fine control (Shift = fine, no Shift = grid snap)
      expect(new_position["x"]).to eq(original_position["x"] + 1)
    end

    it "deselects component with Escape" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='keyboard-test-1']")
      component.click

      expect(page).to have_css("[data-component-id='keyboard-test-1'].ring-2")

      # Press Escape
      page.driver.browser.action.send_keys(:escape).perform

      expect(page).not_to have_css("[data-component-id='keyboard-test-1'].ring-2")
    end
  end

  describe "position and size coordinate inputs" do
    let(:template_with_component) do
      create(:template, components: [
        {
          "id" => "position-input-test-1",
          "type" => "schedule",
          "position" => { "x" => 10, "y" => 20 },
          "size" => { "width" => 30, "height" => 25 },
          "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
        }
      ])
    end

    it "shows position and size inputs in properties panel when component selected" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        expect(page).to have_content("POSITION & SIZE")
        # For letter paper (8.5" x 11"): x=10% → 0.85", y=20% → 2.2", width=30% → 2.55", height=25% → 2.75"
        expect(page).to have_field("position_x", with: "0.85")
        expect(page).to have_field("position_y", with: "2.20")
        expect(page).to have_field("size_width", with: "2.55")
        expect(page).to have_field("size_height", with: "2.75")
      end
    end

    it "updates component position when X input is changed" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Enter 2.0 inches (which is 23.5% of 8.5" paper)
        fill_in "position_x", with: "2.0"
      end

      # Trigger change event by clicking elsewhere
      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # 2.0" / 8.5" = 23.5%, should be close to that
      expect(template_with_component.components.first["position"]["x"]).to be_within(3).of(23.5)
    end

    it "updates component position when Y input is changed" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Enter 4.0 inches (which is 36.4% of 11" paper)
        fill_in "position_y", with: "4.0"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # 4.0" / 11" = 36.4%, should be close to that
      expect(template_with_component.components.first["position"]["y"]).to be_within(3).of(36.4)
    end

    it "updates component size when width input is changed" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Enter 3.5 inches (which is 41.2% of 8.5" paper)
        fill_in "size_width", with: "3.5"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # 3.5" / 8.5" = 41.2%, should be close to that
      expect(template_with_component.components.first["size"]["width"]).to be_within(3).of(41.2)
    end

    it "updates component size when height input is changed" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Enter 4.0 inches (which is 36.4% of 11" paper)
        fill_in "size_height", with: "4.0"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # 4.0" / 11" = 36.4%, should be close to that
      expect(template_with_component.components.first["size"]["height"]).to be_within(3).of(36.4)
    end

    it "respects minimum size constraint" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        fill_in "size_width", with: "3"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # Should be clamped to minimum (around 5% snapped to grid)
      expect(template_with_component.components.first["size"]["width"]).to be >= 5
    end

    it "respects maximum position bounds" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Component is 30% wide, so max X should be around 70%
        fill_in "position_x", with: "90"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # Should be clamped so component stays within canvas (allowing for grid snap)
      expect(template_with_component.components.first["position"]["x"]).to be <= 72
    end

    it "applies physical unit grid snapping to position values" do
      visit edit_template_path(template_with_component)

      find("[data-component-id='position-input-test-1']").click

      within("#properties-panel") do
        # Enter 1.9 inches (will snap to 2.0" or 1.75")
        fill_in "position_x", with: "1.9"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_component.reload
      # Should snap to physical unit grid (0.25" = ~2.94% for letter X)
      grid_snap_x = (0.25 / 8.5) * 100
      position_x = template_with_component.components.first["position"]["x"]
      # Check that it snapped to a grid line (within floating point tolerance)
      remainder = position_x % grid_snap_x
      # The remainder should be very close to 0 or very close to grid_snap_x
      expect([remainder.round(2), (grid_snap_x - remainder).round(2)].min).to be < 0.1
    end

    it "moves component visually when position is changed" do
      visit edit_template_path(template_with_component)

      component = find("[data-component-id='position-input-test-1']")
      # Get original position as percentage from inline style
      original_left = page.evaluate_script("document.querySelector('[data-component-id=\"position-input-test-1\"]').style.left")

      component.click

      within("#properties-panel") do
        # Enter 4.25 inches (which is 50% of 8.5" paper)
        fill_in "position_x", with: "4.25"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      # Component should have moved visually - check the inline style
      new_left = page.evaluate_script("document.querySelector('[data-component-id=\"position-input-test-1\"]').style.left")
      expect(new_left).not_to eq(original_left)
      expect(new_left).to eq("50%")
    end
  end

  describe "row height setting" do
    describe "task_list row height" do
      let(:template_with_task_list) do
        create(:template, components: [
          {
            "id" => "row-height-test-1",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "Tasks", "row_height" => 24 }
          }
        ])
      end

      it "shows row height input in properties panel" do
        visit edit_template_path(template_with_task_list)

        find("[data-component-id='row-height-test-1']").click

        within("#properties-panel") do
          expect(page).to have_content("Row Height (px)")
          expect(page).to have_field("row_height", with: "24")
        end
      end

      it "updates row height when changed in properties panel" do
        visit edit_template_path(template_with_task_list)

        find("[data-component-id='row-height-test-1']").click

        within("#properties-panel") do
          fill_in "row_height", with: "32"
        end

        find("#canvas").click

        expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

        template_with_task_list.reload
        expect(template_with_task_list.components.first["config"]["row_height"]).to eq(32)
      end

      it "renders rows with specified height" do
        template = create(:template, components: [
          {
            "id" => "row-height-render-1",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "", "row_height" => 32 }
          }
        ])

        visit edit_template_path(template)

        component = find("[data-component-id='row-height-render-1']")
        row = component.find("[data-checkbox]", match: :first).find(:xpath, "..")

        expect(row[:style]).to include("height: 32px")
      end

      it "uses default row height of 24px for new task_list components" do
        visit edit_template_path(template)

        canvas = find("#canvas")
        find("[data-component-type='task_list']").drag_to(canvas)

        expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

        template.reload
        expect(template.components.first["config"]["row_height"]).to eq(24)
      end
    end

    describe "notes row height" do
      let(:template_with_notes) do
        create(:template, components: [
          {
            "id" => "notes-row-height-1",
            "type" => "notes",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "line_style" => "lined", "title" => "Notes", "row_height" => 24 }
          }
        ])
      end

      it "shows row height input in properties panel for notes" do
        visit edit_template_path(template_with_notes)

        find("[data-component-id='notes-row-height-1']").click

        within("#properties-panel") do
          expect(page).to have_content("Row Height (px)")
          expect(page).to have_field("row_height", with: "24")
        end
      end

      it "updates notes row height when changed in properties panel" do
        visit edit_template_path(template_with_notes)

        find("[data-component-id='notes-row-height-1']").click

        within("#properties-panel") do
          fill_in "row_height", with: "28"
        end

        find("#canvas").click

        expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

        template_with_notes.reload
        expect(template_with_notes.components.first["config"]["row_height"]).to eq(28)
      end

      it "renders note lines with specified height" do
        template = create(:template, components: [
          {
            "id" => "notes-render-height-1",
            "type" => "notes",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "line_style" => "lined", "title" => "", "row_height" => 36 }
          }
        ])

        visit edit_template_path(template)

        component = find("[data-component-id='notes-render-height-1']")
        line = component.find("[data-line]", match: :first)

        expect(line[:style]).to include("height: 36px")
      end

      it "uses default row height of 24px for new notes components" do
        visit edit_template_path(template)

        canvas = find("#canvas")
        find("[data-component-type='notes']").drag_to(canvas)

        expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

        template.reload
        expect(template.components.first["config"]["row_height"]).to eq(24)
      end
    end
  end

  describe "editable task items" do
    let(:template_with_task_list) do
      create(:template, components: [
        {
          "id" => "task-items-test-1",
          "type" => "task_list",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "Tasks", "row_height" => 24, "items" => [] }
        }
      ])
    end

    it "shows pre-filled items section in properties panel" do
      visit edit_template_path(template_with_task_list)

      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        expect(page).to have_content("Pre-filled Items")
        expect(page).to have_content("Leave blank for empty rows")
      end
    end

    it "shows one input per row based on rows count" do
      visit edit_template_path(template_with_task_list)

      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        # Should have 3 inputs for 3 rows
        expect(page).to have_css("input[name^='item_']", count: 3)
        expect(page).to have_field("item_0")
        expect(page).to have_field("item_1")
        expect(page).to have_field("item_2")
      end
    end

    it "shows row number next to each input" do
      visit edit_template_path(template_with_task_list)

      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        expect(page).to have_content("1")
        expect(page).to have_content("2")
        expect(page).to have_content("3")
      end
    end

    it "saves item text when input is changed" do
      visit edit_template_path(template_with_task_list)

      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        fill_in "item_0", with: "Buy groceries"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template_with_task_list.reload
      expect(template_with_task_list.components.first["config"]["items"][0]).to eq("Buy groceries")
    end

    it "displays item text next to checkbox on canvas" do
      template = create(:template, components: [
        {
          "id" => "task-display-test-1",
          "type" => "task_list",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "", "row_height" => 24, "items" => ["Buy groceries", "Walk the dog", ""] }
        }
      ])

      visit edit_template_path(template)

      component = find("[data-component-id='task-display-test-1']")
      expect(component).to have_content("Buy groceries")
      expect(component).to have_content("Walk the dog")
    end

    it "updates number of item inputs when rows count changes" do
      visit edit_template_path(template_with_task_list)

      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        expect(page).to have_css("input[name^='item_']", count: 3)

        fill_in "rows", with: "5"
      end

      find("#canvas").click

      # Re-click to refresh properties panel
      find("[data-component-id='task-items-test-1']").click

      within("#properties-panel") do
        expect(page).to have_css("input[name^='item_']", count: 5)
      end
    end

    it "escapes HTML in item text to prevent XSS" do
      template = create(:template, components: [
        {
          "id" => "xss-test-1",
          "type" => "task_list",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "rows" => 2, "checkbox_style" => "square", "title" => "", "row_height" => 24, "items" => ["<script>alert('xss')</script>", "Normal text"] }
        }
      ])

      visit edit_template_path(template)

      component = find("[data-component-id='xss-test-1']")
      # The script tag should be displayed as text, not executed
      expect(component).to have_content("<script>")
      # Should not have an actual script element
      expect(component).not_to have_css("script")
    end

    it "preserves existing items when adding new ones" do
      template = create(:template, components: [
        {
          "id" => "preserve-test-1",
          "type" => "task_list",
          "position" => { "x" => 10, "y" => 10 },
          "size" => { "width" => 30, "height" => 40 },
          "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "", "row_height" => 24, "items" => ["First task", "", ""] }
        }
      ])

      visit edit_template_path(template)

      find("[data-component-id='preserve-test-1']").click

      within("#properties-panel") do
        expect(page).to have_field("item_0", with: "First task")

        fill_in "item_1", with: "Second task"
      end

      find("#canvas").click

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components.first["config"]["items"][0]).to eq("First task")
      expect(template.components.first["config"]["items"][1]).to eq("Second task")
    end

    it "includes items array in default config for new task_list components" do
      visit edit_template_path(template)

      canvas = find("#canvas")
      find("[data-component-type='task_list']").drag_to(canvas)

      expect(page).to have_css("#canvas[data-save-status='saved']", wait: 5)

      template.reload
      expect(template.components.first["config"]["items"]).to eq([])
    end
  end
end
