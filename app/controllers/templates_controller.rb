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

  def edit
    @template = Template.find(params[:id])
  end

  def update
    @template = Template.find(params[:id])

    update_params = template_params
    if update_params[:components].is_a?(String)
      update_params[:components] = JSON.parse(update_params[:components])
    end

    if @template.update(update_params)
      respond_to do |format|
        format.html { redirect_to edit_template_path(@template), notice: "Template saved." }
        format.json { render json: { success: true } }
      end
    else
      respond_to do |format|
        format.html { render :edit, status: :unprocessable_entity }
        format.json { render json: { errors: @template.errors }, status: :unprocessable_entity }
      end
    end
  end

  def destroy
    @template = Template.find(params[:id])
    @template.destroy
    redirect_to templates_path, notice: "Template deleted."
  end

  private

  def template_params
    params.require(:template).permit(:name, :paper_size, :components)
  end
end
