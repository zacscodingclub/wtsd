class Template < ApplicationRecord
  enum :paper_size, { letter: 0, a4: 1, half_letter: 2, a5: 3 }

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

  def paper_dimensions
    case paper_size
    when "letter"
      { width: "8.5in", height: "11in" }
    when "a4"
      { width: "210mm", height: "297mm" }
    when "half_letter"
      { width: "5.5in", height: "8.5in" }
    when "a5"
      { width: "148mm", height: "210mm" }
    else
      { width: "8.5in", height: "11in" }
    end
  end

  def paper_dimension_style
    dims = paper_dimensions
    "width: #{dims[:width]}; height: #{dims[:height]};"
  end

  def paper_size_label
    case paper_size
    when "letter" then "Letter (8.5\" × 11\")"
    when "a4" then "A4 (210 × 297mm)"
    when "half_letter" then "Half Letter (5.5\" × 8.5\")"
    when "a5" then "A5 (148 × 210mm)"
    else paper_size.upcase
    end
  end
end
