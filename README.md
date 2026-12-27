# Would you stop in time?

You are driving at 50 km/h and a ball rolls into the road. How far does the car go before it stops?

**[Play it here](https://anmolgupta-24.github.io/braking-explorable/)**

## Part 1: Brake for the ball

1. Press **Start driving**.
2. Wait for the ball.
3. Tap the button, tap the road or press Space to brake.

The orange bar shows how far the car went before you braked. The blue bar shows how far it went while braking.

## Part 2: Go faster

1. Move the slider to guess where the car will stop.
2. Drive at 30, 60 and 90 km/h, and brake when the light turns red.
3. Compare the three stops with your guesses.

## Part 3: Answer a text

1. Drive with your phone off and brake at the red light.
2. Drive again while you answer texts from a friend.
3. Compare how late you braked.

## How it works

- Distance before braking = speed × reaction time
- Braking distance = speed² ÷ (2 × braking strength)

The braking strength is 6.5 m/s². This matches the typical braking distances in the [UK Highway Code](https://assets.publishing.service.gov.uk/media/65f97642aa9b760011fbda4e/the-highway-code-stopping-distances.pdf). The ball appears 24 metres ahead, so you have about 0.66 seconds to brake.

In the game you know that you will have to brake. Real drivers often don't, so they need more time: about 1.25 seconds for a common signal like a brake light ([Marc Green, Driver Reaction Time](https://visualexpert.com/Resources/reactiontime.html)).

## Run it

Open `index.html` in a browser. There is nothing to install.

- `index.html`: the page
- `style.css`: the look
- `road.js`: the driving, the braking and the road, shared by all parts
- `drive.js`: part 1, the ball
- `speeds.js`: part 2, the three speeds
- `texting.js`: part 3, the texts
