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
end
