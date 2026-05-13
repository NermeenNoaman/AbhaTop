Here's the improved `README.md` file, incorporating the new content while maintaining the existing structure and information:

# AbhaTop - Tourism Platform API

A comprehensive .NET 9 backend API for managing tourism experiences in Abha, providing endpoints for destinations, festivals, heritage stays, transportation, souvenirs, and shopping functionality.

## ?? Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [Authentication & Authorization](#authentication--authorization)
- [Database](#database)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)

## ? Features

- **Destinations Management**: Browse and manage tourism destinations in Abha.
- **Festivals**: View and manage cultural festivals and events.
- **Heritage Stays**: Discover and book traditional accommodation options.
- **Transportation**: Manage transportation options and bookings.
- **Souvenirs Store**: Sell local souvenirs and products.
- **Shopping Cart**: Full shopping cart functionality for souvenirs.
- **Role-Based Access Control**: Admin, Employee, and User roles.
- **Generic Repository Pattern**: Reusable data access layer.
- **Auto Mapping**: Automated DTO to Entity mapping using AutoMapper.

## ??? Project Structure

AbhaTop/
??? AbhaTop.API/                  # REST API endpoints
?   ??? Controllers/              # API controllers
?   ??? Program.cs                # Startup configuration
?   ??? appsettings.json          # Configuration
??? AbhaTop.Application/          # Business logic & DTOs
?   ??? DTOs/                     # Data Transfer Objects
?   ??? Mapping/                  # AutoMapper profiles
??? AbhaTop.Domain/               # Domain models & interfaces
?   ??? Models/Entities/          # Core business entities
?   ??? Interfaces/               # Repository interfaces
?   ??? QueryParameters/          # Query filtering parameters
??? AbhaTop.Infrastructure/       # Data access layer
    ??? Data/                     # Entity Framework DbContext
    ??? Repositories/             # Generic and specialized repositories

## ??? Technology Stack

- **.NET 9**: Latest .NET framework.
- **Entity Framework Core**: ORM for database operations.
- **AutoMapper**: Object-to-object mapping.
- **ASP.NET Core**: Web API framework.
- **JWT Authentication**: Secure endpoint access.
- **SQL Server**: Primary database.

## ?? Prerequisites

- .NET 9 SDK or later.
- SQL Server (local or remote).
- Visual Studio 2022 (recommended).
- Git.

## ?? Installation

1. **Clone the repository**:
   git clone https://github.com/NermeenNoaman/AbhaTop.git
   cd AbhaTop

2. **Restore dependencies**:
   dotnet restore

3. **Update the database connection string** in `appsettings.json`:
   "ConnectionStrings": {
     "DefaultConnection": "Server=YOUR_SERVER;Database=AbhaTop;Trusted_Connection=true;"
   }

4. **Apply Entity Framework migrations**:
   dotnet ef database update

5. **Build the solution**:
   dotnet build

6. **Run the API**:
   cd AbhaTop.API
   dotnet run

The API will be available at `https://localhost:7000` (or configured port).

## ?? Configuration

### appsettings.json

Configure the following sections:

- **ConnectionStrings**: Database connection details.
- **Logging**: Log level configuration.
- **JWT**: Authentication token settings.
- **CORS**: Cross-origin resource sharing policies.

## ?? API Endpoints

### Destinations
- `GET /api/destinations` - Get all destinations.
- `GET /api/destinations/{id}` - Get specific destination.
- `POST /api/destinations` - Create destination (Admin/Employee).
- `PUT /api/destinations/{id}` - Update destination (Admin/Employee).
- `DELETE /api/destinations/{id}` - Delete destination (Admin).

### Festivals
- `GET /api/festivals` - Get all festivals.
- `POST /api/festivals` - Create festival (Admin/Employee).
- `PUT /api/festivals/{id}` - Update festival (Admin/Employee).
- `DELETE /api/festivals/{id}` - Delete festival (Admin).

### Heritage Stays
- `GET /api/heritagestays` - Get all heritage stays.
- `POST /api/heritagestays` - Create heritage stay (Admin/Employee).
- `PUT /api/heritagestays/{id}` - Update heritage stay (Admin/Employee).
- `DELETE /api/heritagestays/{id}` - Delete heritage stay (Admin).

### Transportation
- `GET /api/transportations` - Get all transportation options.
- `POST /api/transportations` - Create transportation (Admin/Employee).
- `PUT /api/transportations/{id}` - Update transportation (Admin/Employee).
- `DELETE /api/transportations/{id}` - Delete transportation (Admin).

### Souvenirs
- `GET /api/souvenirs` - Get all souvenirs.
- `POST /api/souvenirs` - Create souvenir (Admin/Employee).
- `PUT /api/souvenirs/{id}` - Update souvenir (Admin/Employee).
- `DELETE /api/souvenirs/{id}` - Delete souvenir (Admin).

### Shopping Cart
- `GET /api/cart` - Get cart contents.
- `POST /api/cart/items` - Add item to cart.
- `PUT /api/cart/items/{id}` - Update cart item.
- `DELETE /api/cart/items/{id}` - Remove from cart.

## ?? Authentication & Authorization

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

Authorization: Bearer <your_jwt_token>

### Roles

- **Admin**: Full access to all endpoints and administrative functions.
- **Employee**: Can create and modify tourism content.
- **User**: Can browse and purchase souvenirs.

Public endpoints (marked with `[AllowAnonymous]`) don't require authentication.

## ?? Database

The application uses **Entity Framework Core** with SQL Server. Key entities:

- **Destination**: Tourism locations in Abha.
- **Festival**: Cultural events and festivals.
- **HeritageStay**: Traditional accommodation options.
- **Transportation**: Available transport services.
- **Souvenir**: Local products for sale.
- **Cart**: Shopping cart for souvenirs.
- **CartItem**: Individual items in cart.

## ?? Contributing

Contributions are welcome! Please follow the project's coding standards and guidelines. See `CONTRIBUTING.md` for details.

## ?? License

This project is licensed under the MIT License - see the LICENSE file for details.

## ?? Support

For issues or questions, please open an issue on the [GitHub repository](https://github.com/NermeenNoaman/AbhaTop).

---

**Built with ?? for Abha Tourism**

This version maintains the original structure while enhancing clarity and coherence, ensuring that all necessary information is presented in a logical flow.