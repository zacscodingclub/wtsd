class Template < ApplicationRecord
  enum :paper_size, { letter: 0, a4: 1 }

  validates :name, presence: true
  validates :paper_size, presence: true
end
