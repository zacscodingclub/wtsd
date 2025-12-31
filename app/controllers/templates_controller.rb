class TemplatesController < ApplicationController
  def index
    @templates = Template.all.order(updated_at: :desc)
  end
end
