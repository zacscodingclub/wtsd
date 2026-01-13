require "rails_helper"

RSpec.describe "Templates", type: :request do
  describe "GET /templates" do
    it "returns success" do
      get templates_path
      expect(response).to have_http_status(:success)
    end

    it "displays existing templates" do
      template = create(:template, name: "My Planner")
      get templates_path
      expect(response.body).to include("My Planner")
    end
  end

  describe "GET /templates/new" do
    it "returns success" do
      get new_template_path
      expect(response).to have_http_status(:success)
    end
  end

  describe "POST /templates" do
    it "creates a template and redirects to edit" do
      expect {
        post templates_path, params: { template: { name: "New Planner", paper_size: "letter" } }
      }.to change(Template, :count).by(1)

      expect(response).to redirect_to(edit_template_path(Template.last))
    end

    it "re-renders new on validation error" do
      post templates_path, params: { template: { name: "", paper_size: "letter" } }
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "GET /templates/:id" do
    it "returns success" do
      template = create(:template)
      get template_path(template)
      expect(response).to have_http_status(:success)
    end

    it "displays the template name" do
      template = create(:template, name: "Print Me")
      get template_path(template)
      expect(response.body).to include("Print Me")
    end
  end

  describe "GET /templates/:id/edit" do
    it "returns success" do
      template = create(:template)
      get edit_template_path(template)
      expect(response).to have_http_status(:success)
    end
  end

  describe "PATCH /templates/:id" do
    it "updates the template" do
      template = create(:template, name: "Old Name")
      patch template_path(template), params: { template: { name: "New Name" } }
      expect(template.reload.name).to eq("New Name")
    end

    it "updates components via JSON" do
      template = create(:template)
      components = [{ "id" => "123", "type" => "schedule" }]

      patch template_path(template),
            params: { template: { components: components.to_json } },
            as: :json

      expect(response).to have_http_status(:success)
      expect(template.reload.components).to eq(components)
    end
  end

  describe "DELETE /templates/:id" do
    it "destroys the template and redirects" do
      template = create(:template)
      expect {
        delete template_path(template)
      }.to change(Template, :count).by(-1)

      expect(response).to redirect_to(templates_path)
    end
  end

  describe "print view uses row_height from config" do
    describe "task_list component" do
      it "renders rows with the configured row_height" do
        template = create(:template, components: [
          {
            "id" => "task-print-1",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "Tasks", "row_height" => 32 }
          }
        ])

        get template_path(template)

        expect(response.body).to include("height: 32px")
      end

      it "uses default row_height when not specified in config" do
        template = create(:template, components: [
          {
            "id" => "task-print-2",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "rows" => 3, "checkbox_style" => "square", "title" => "Tasks" }
          }
        ])

        get template_path(template)

        # Should use default of 28px (the new default)
        expect(response.body).to include("height: 28px")
      end
    end

    describe "notes component" do
      it "renders lines with the configured row_height" do
        template = create(:template, components: [
          {
            "id" => "notes-print-1",
            "type" => "notes",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "line_style" => "lined", "title" => "Notes", "row_height" => 36 }
          }
        ])

        get template_path(template)

        expect(response.body).to include("height: 36px")
      end

      it "uses default row_height when not specified in config" do
        template = create(:template, components: [
          {
            "id" => "notes-print-2",
            "type" => "notes",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => { "line_style" => "lined", "title" => "Notes" }
          }
        ])

        get template_path(template)

        # Should use default of 28px (the new default)
        expect(response.body).to include("height: 28px")
      end
    end

    describe "task_list pre-filled items" do
      it "renders pre-filled item text in print view" do
        template = create(:template, components: [
          {
            "id" => "items-print-1",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => {
              "rows" => 3,
              "checkbox_style" => "square",
              "title" => "Tasks",
              "row_height" => 28,
              "items" => ["Buy groceries", "Walk the dog", ""]
            }
          }
        ])

        get template_path(template)

        expect(response.body).to include("Buy groceries")
        expect(response.body).to include("Walk the dog")
      end

      it "escapes HTML in item text to prevent XSS" do
        template = create(:template, components: [
          {
            "id" => "items-xss-1",
            "type" => "task_list",
            "position" => { "x" => 10, "y" => 10 },
            "size" => { "width" => 30, "height" => 40 },
            "config" => {
              "rows" => 2,
              "checkbox_style" => "square",
              "title" => "Tasks",
              "row_height" => 28,
              "items" => ["<script>alert('xss')</script>", "Normal text"]
            }
          }
        ])

        get template_path(template)

        # Should escape the script tag
        expect(response.body).to include("&lt;script&gt;")
        expect(response.body).not_to include("<script>alert")
      end
    end
  end
end
