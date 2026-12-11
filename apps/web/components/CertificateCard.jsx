import Image from 'next/image';
import LeadCaptureModal from './LeadCaptureModal';

export default function CertificateCard({ courseId, courseName, title }) {
  return (
    <div className="surface-card p-6 text-center h-fit">
      <h3 className="font-semibold mb-5 leading-snug">
        {title ? <span className="text-accent">{title}</span> : <>Get your International Level Certificate with <span className="text-accent">Orbit Training Center</span></>}
      </h3>
      <div className="corner relative aspect-[4/3] rounded-button overflow-hidden border border-secondary/25 mb-5">
        <Image src="/course/certificate-sample.webp" alt="Orbit Training Center certificate of completion" fill className="object-cover" sizes="(min-width: 1024px) 430px, 100vw" />
      </div>
      <LeadCaptureModal
        trigger="Enroll Now"
        triggerClassName="btn-solid w-full"
        heading="Enroll Now"
        courseId={courseId}
        courseName={courseName}
        source={courseName ? `enroll:${courseName}` : 'enroll'}
        submitLabel="Enroll Now"
      />
    </div>
  );
}
