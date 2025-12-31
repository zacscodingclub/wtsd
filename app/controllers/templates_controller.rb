class TemplatesController < ApplicationController
  def index
    @templates = Template.all.order(updated_at: :desc)
  end

  def new
    @template = Template.new(paper_size: :letter)
  end

  def create
    @template = Template.new(template_params)
    if @template.save
      redirect_to edit_template_path(@template)
    else
      render :new, status: :unprocessable_entity
    end
  end

  def show
    @template = Template.find(params[:id])
  end

  private

  def template_params
    params.require(:template).permit(:name, :paper_size)
  end
end
