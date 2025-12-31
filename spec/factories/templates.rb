FactoryBot.define do
  factory :template do
    name { "My Daily Planner" }
    paper_size { :letter }
    components { [] }

    trait :with_schedule do
      components do
        [
          {
            "id" => SecureRandom.uuid,
            "type" => "schedule",
            "position" => { "x" => 5, "y" => 5 },
            "size" => { "width" => 45, "height" => 90 },
            "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
          }
        ]
      end
    end

    trait :a4 do
      paper_size { :a4 }
    end
  end
end
