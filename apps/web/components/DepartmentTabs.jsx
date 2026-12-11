'use client';

import { useState } from 'react';

export default function DepartmentTabs({ departments }) {
  const [active, setActive] = useState(0);
  const current = departments[active];

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6">
        {departments.map((dept, i) => (
          <button
            key={dept.name}
            type="button"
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
      <div className="surface-card p-6 lg:p-8">
        <h3 className="font-medium text-lg mb-4">
          Courses for <span className="text-accent">{current.name}</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {current.courses.map((course) => (
            <span key={course} className="text-sm font-mono border border-secondary/35 rounded-button px-3 py-1.5 text-neutral">
              {course}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
