import { Option } from "./StepForm";

/** Who can see the community's businesses. */
export function AccessChoice({
  isPublic,
  onChange,
}: {
  isPublic: boolean;
  onChange: (isPublic: boolean) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">Who can look around?</legend>
      <Option
        type="radio"
        title="Anyone"
        text="Visitors can open business pages. Phone numbers and emails stay hidden until they sign in."
        checked={isPublic}
        onChange={() => onChange(true)}
      />
      <Option
        type="radio"
        title="Members only"
        text="People can find your community's name, but must sign in to see any business."
        checked={!isPublic}
        onChange={() => onChange(false)}
      />
    </fieldset>
  );
}