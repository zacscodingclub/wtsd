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
end
