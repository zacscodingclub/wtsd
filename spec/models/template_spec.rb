require "rails_helper"

RSpec.describe Template, type: :model do
  describe "validations" do
    it "requires a name" do
      template = Template.new(name: nil, paper_size: :letter)
      expect(template).not_to be_valid
      expect(template.errors[:name]).to include("can't be blank")
    end

    it "requires a paper_size" do
      template = Template.new(name: "My Template", paper_size: nil)
      expect(template).not_to be_valid
    end

    it "only allows valid paper sizes" do
      template = Template.new(name: "My Template", paper_size: :letter)
      expect(template).to be_valid

      template.paper_size = :a4
      expect(template).to be_valid
    end

    it "supports all paper sizes" do
      expect(Template.paper_sizes.keys).to contain_exactly("letter", "a4", "half_letter", "a5")
    end
  end

  describe "components" do
    it "defaults to empty array" do
      template = Template.create!(name: "My Template", paper_size: :letter)
      expect(template.components).to eq([])
    end

    it "stores component data as JSON" do
      components = [
        { "id" => "abc-123", "type" => "schedule", "position" => { "x" => 10, "y" => 10 } }
      ]
      template = Template.create!(name: "My Template", paper_size: :letter, components: components)
      template.reload
      expect(template.components).to eq(components)
    end
  end

  describe "pages" do
    it "defaults to one empty page" do
      template = Template.create!(name: "My Template", paper_size: :letter)
      expect(template.pages.length).to eq(1)
      expect(template.pages.first["components"]).to eq([])
      expect(template.pages.first["id"]).to be_present
    end

    it "stores multiple pages with components" do
      pages = [
        { "id" => "page-1", "components" => [{ "id" => "c1", "type" => "schedule" }] },
        { "id" => "page-2", "components" => [{ "id" => "c2", "type" => "notes" }] }
      ]
      template = Template.create!(name: "My Template", paper_size: :letter, pages: pages)
      template.reload
      expect(template.pages.length).to eq(2)
      expect(template.pages.first["id"]).to eq("page-1")
      expect(template.pages.second["id"]).to eq("page-2")
    end

    it "provides components as alias for first page components" do
      pages = [
        { "id" => "page-1", "components" => [{ "id" => "c1", "type" => "schedule" }] }
      ]
      template = Template.create!(name: "My Template", paper_size: :letter, pages: pages)
      expect(template.components).to eq([{ "id" => "c1", "type" => "schedule" }])
    end

    it "setting components updates first page" do
      template = Template.create!(name: "My Template", paper_size: :letter)
      template.components = [{ "id" => "c1", "type" => "notes" }]
      template.save!
      template.reload
      expect(template.pages.first["components"]).to eq([{ "id" => "c1", "type" => "notes" }])
    end
  end
end
