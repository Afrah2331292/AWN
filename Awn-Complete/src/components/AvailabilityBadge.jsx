export default function AvailabilityBadge({ available }) {
  return <span className={available ? 'pill accepted' : 'pill declined'}>
    {available ? 'Available' : 'Unavailable'}
  </span>;
}
