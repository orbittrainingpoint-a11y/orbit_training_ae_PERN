'use client';

import { useState } from 'react';
import CourseCard from './CourseCard';

// Every department's cards are in the HTML (inactive tabs are only hidden), so all the
// course links stay crawlable; the tabs just switch which grid is visible.
export default function DepartmentTabs({ departments }) {
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6" role="tablist">
        {departments.map((dept, i) => (
          <button
            key={dept.name}
            type="button"
            role="tab"
            aria-selected={active === i}
            onClick={() => setActive(i)}
            className={`text-sm font-mono rounded-button px-4 py-2 border transition-colors ${
              active === i
                ? 'border-accent text-accent bg-accent/10'
                : 'border-secondary/40 text-neutral hover:border-accent hover:text-accent'
            }`}
          >
            {dept.name}
          </button>
        ))}
      </div>
      {departments.map((dept, i) => (
        <div key={dept.name} role="tabpanel" hidden={active !== i}>
          <h3 className="font-medium text-lg mb-5">
            Courses for <span className="text-accent">{dept.name}</span>
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {dept.courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
