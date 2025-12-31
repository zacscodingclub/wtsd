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
end
