\# CyberSentinel — API Documentation



\## 1. Overview



CyberSentinel provides a REST API developed with FastAPI.



The API manages authentication, security dashboards, IT assets, threats, alerts and reports.



\*\*Base URL (local development):\*\*



`http://127.0.0.1:8000`



\*\*Interactive API documentation:\*\*



`http://127.0.0.1:8000/docs`



\## 2. Authentication



CyberSentinel uses JWT bearer tokens for protected endpoints.



\### Authentication Endpoints



| Method | Endpoint | Description | Access |

|---|---|---|---|

| POST | `/auth/register` | Create a user account | Public |

| POST | `/auth/login` | Authenticate a user | Public |

| GET | `/auth/me` | Get current user information | Authenticated |

| GET | `/auth/admin-check` | Verify administrator access | Admin |



\### Registration



`POST /auth/register`



Creates a new user account.



New accounts are assigned the `analyst` role by default.



Possible response:

\- `201 Created` — Account successfully created.

\- `409 Conflict` — Username or email already exists.



\### Login



`POST /auth/login`



Authenticates a user and returns an access token.



Successful response contains:



\- `access\_token`

\- `token\_type`

\- `username`

\- `role`



Possible response:

\- `200 OK` — Authentication successful.

\- `401 Unauthorized` — Invalid username or password.



\### Current User



`GET /auth/me`



Returns the authenticated user's ID, username, email and role.



\### Administrator Check



`GET /auth/admin-check`



Checks whether the authenticated user has administrator privileges.



A user without administrator privileges receives `403 Forbidden`.



\## 3. Security Dashboard



| Method | Endpoint | Description | Access |

|---|---|---|---|

| GET | `/dashboard/overview` | Retrieve dashboard overview data | Authenticated |



\## 4. Asset Management



| Method | Endpoint | Description | Access |

|---|---|---|---|

| GET | `/assets/` | Retrieve assets | Authenticated |

| POST | `/assets/` | Create an asset | Authenticated |

| PUT | `/assets/{asset\_id}` | Update an asset | Authenticated |

| DELETE | `/assets/{asset\_id}` | Delete an asset | Authenticated |



Asset creation returns `201 Created`.



\## 5. Threat Management



| Method | Endpoint | Description | Access |

|---|---|---|---|

| GET | `/threats/` | Retrieve threats | Authenticated |

| POST | `/threats/` | Create a threat | Authenticated |

| PUT | `/threats/{threat\_id}` | Update a threat | Authenticated |

| DELETE | `/threats/{threat\_id}` | Delete a threat | Authenticated |



Threat severity values defined in the backend:



\- `low`

\- `medium`

\- `high`

\- `critical`



Threat status values defined in the backend:



\- `open`

\- `in\_progress`

\- `resolved`



Threat creation returns `201 Created`.



\## 6. Alert Management



| Method | Endpoint | Description | Access |

|---|---|---|---|

| GET | `/alerts/` | Retrieve alerts | Authenticated |

| POST | `/alerts/` | Create an alert | Authenticated |

| PUT | `/alerts/{alert\_id}` | Update an alert | Authenticated |

| DELETE | `/alerts/{alert\_id}` | Delete an alert | Authenticated |



Alert creation returns `201 Created`.



\## 7. Reports



| Method | Endpoint | Description | Access |

|---|---|---|---|

| GET | `/reports/pdf` | Generate or retrieve a PDF report | Authenticated |



The endpoint implementation defines the report generation behavior and any query parameters.



\## 8. System Endpoints



| Method | Endpoint | Description |

|---|---|---|

| GET | `/` | API status and version |

| GET | `/health` | Application health check |



\## 9. Authorization



Protected endpoints require a valid JWT bearer token.



Include the token in the HTTP request header:



```http

Authorization: Bearer YOUR\_ACCESS\_TOKEN

```



The following router groups require an authenticated user:



\- Dashboard

\- Assets

\- Threats

\- Alerts

\- Reports



The administrator check additionally requires the `admin` role.



\## 10. HTTP Status Codes



| Status | Meaning |

|---|---|

| 200 | Successful request |

| 201 | Resource created |

| 401 | Authentication required or invalid credentials |

| 403 | Insufficient permissions |

| 409 | Resource conflict |



Actual responses depend on the endpoint implementation.



\## 11. API Testing



The recommended way to explore and test the API during development is FastAPI Swagger UI:



`http://127.0.0.1:8000/docs`



Swagger UI allows developers to inspect available endpoints, view request schemas and test API operations.



\## 12. Development Notes



\- The API is developed with FastAPI.

\- Request validation uses Pydantic.

\- Database access uses SQLAlchemy.

\- MySQL is the configured database.

\- JWT is used for authentication.

\- This documentation describes the currently identified routes.



\---



\*\*CyberSentinel — Cybersecurity Management Platform\*\*



Developer: Benjamin Nasha Elonga



GitHub: \[CyberSentinel](https://github.com/benjaminnashaelonga/CyberSentinel)

