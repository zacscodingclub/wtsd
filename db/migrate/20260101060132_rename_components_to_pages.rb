class RenameComponentsToPages < ActiveRecord::Migration[8.1]
  def up
    rename_column :templates, :components, :pages

    # Convert existing components arrays to pages format
    execute <<-SQL
      UPDATE templates
      SET pages = jsonb_build_array(
        jsonb_build_object(
          'id', gen_random_uuid()::text,
          'components', pages
        )
      )
    SQL
  end

  def down
    # Extract components from first page
    execute <<-SQL
      UPDATE templates
      SET pages = COALESCE(pages->0->'components', '[]'::jsonb)
    SQL

    rename_column :templates, :pages, :components
  end
end
