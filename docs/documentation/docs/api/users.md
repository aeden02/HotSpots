# Users — `/api/v1/users`

| Method & path | Access | What it does |
|---|---|---|
| `POST /users/createAccount` | Anyone | Creates an account. |
| `POST /users/login` | Anyone | Logs in and sets the cookie. |
| `POST /users/logout` | Anyone | Logs out and clears the session. |
| `GET /users/me` | Logged in | Returns your own account. |
| `GET /users/getUser/:username` | Anyone | Returns one user's account. |
| `GET /users/getAllUsers` | Admin | Returns every account. |

Passwords are never sent back by any of these routes.

## Creating an account

Send `{ username, email, password, city }`. All four are required.

1. The email must look like `something@something.something`.
2. The username and email must not already be taken. If one is, you get a `409` saying which one.
3. The password is scrambled with **bcrypt** before it is saved, so the real password is never stored.
4. The new account starts with no bookmarks, no recently viewed spots, and no admin rights.
5. If the city is new, it is added to the list of cities, and the server starts filling it with spots in the background (see [Filling a city with spots](spots.md#filling-a-city-with-spots)). You don't wait for this, so the account is created right away.

## Logging in

Send `{ email, password }`. The server finds the account by email and checks the password against the scrambled copy. If either is wrong you get the same `401 Invalid email or password.`, so nobody can use this to find out which emails have accounts.
