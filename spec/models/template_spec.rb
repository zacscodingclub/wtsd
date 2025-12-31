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
end
