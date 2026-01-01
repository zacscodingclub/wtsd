class Template < ApplicationRecord
  enum :paper_size, { letter: 0, a4: 1 }

  validates :name, presence: true
  validates :paper_size, presence: true

  after_initialize :ensure_pages

  def ensure_pages
    return if pages.present? && pages.is_a?(Array) && pages.any?

    self.pages = [{ "id" => SecureRandom.uuid, "components" => [] }]
  end

  def components
    pages&.first&.dig("components") || []
  end

  def components=(value)
    ensure_pages
    pages.first["components"] = value
  end
end
