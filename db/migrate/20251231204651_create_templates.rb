class CreateTemplates < ActiveRecord::Migration[8.0]
  def change
    create_table :templates do |t|
      t.string :name, null: false
      t.integer :paper_size, null: false, default: 0
      t.jsonb :components, null: false, default: []

      t.timestamps
    end
  end
end
