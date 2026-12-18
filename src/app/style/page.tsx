import { Flame } from "@/components/Flame";
import { Picture } from "@/components/Picture";
import { Button, ButtonLink, Card, Chip, Field, PinDots, Screen } from "@/components/ui";
import { notFound } from "next/navigation";
import { PICTURES } from "@/lib/pictures";

// A preview of every building block, for checking the look. Not linked from the app.
export default function StylePage() {
  if (process.env.NODE_ENV === "production") notFound(); // only while building
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <Flame size={48} />
        <div>
          <h1 className="text-3xl leading-none font-extrabold text-brand">Catalyst style</h1>
          <p className="text-sm font-semibold text-muted">Every piece the screens are built from</p>
        </div>
      </header>

      <Card>
        <h2 className="text-xl font-extrabold">Buttons</h2>
        <Button>Check</Button>
        <Button tone="marigold">Next question</Button>
        <Button tone="go">Finish</Button>
        <Button tone="plain">Not now</Button>
        <ButtonLink href="/">Link that looks like a button</ButtonLink>
        <Button disabled>Disabled</Button>
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Chips</h2>
        <div className="flex flex-wrap gap-2">
          <Chip>Science</Chip>
          <Chip tone="marigold">Revision</Chip>
          <Chip tone="mint">Improved</Chip>
          <Chip tone="oops">Needs practice</Chip>
          <Chip selected>Selected</Chip>
        </div>
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Fields + PIN</h2>
        <Field label="Phone number" inputMode="tel" placeholder="+91 98765 43210" hint="Use the number your school has." />
        <PinDots filled={2} />
        <PinDots filled={4} wrong />
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Secret pictures</h2>
        <div className="grid grid-cols-3 gap-3">
          {PICTURES.map((p) => (
            <div key={p} className="flex aspect-square items-center justify-center rounded-2xl bg-bg">
              <Picture name={p} size={48} label />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Flames</h2>
        <div className="flex items-end gap-3">
          <Flame size={24} /> <Flame size={40} /> <Flame size={64} /> <Flame size={40} lit={false} />
        </div>
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Hindi (weekly report)</h2>
        <h3 className="text-2xl font-extrabold text-brand">रिया का यह हफ़्ता</h3>
        <p className="font-semibold">रिया ने इस हफ़्ते पाँच में से पाँच दिन अभ्यास किया। भिन्न में सुधार हुआ है।</p>
      </Card>
    </Screen>
  );
}