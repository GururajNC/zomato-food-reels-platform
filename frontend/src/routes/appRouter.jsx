import React from 'react'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import UserRegister from '../pages/UserRegister';
import UserLogin from '../pages/UserLogin';
import PartnerRegister from '../pages/PartnerRegister';
import PartnerLogin from '../pages/PartnerLogin';
import Home from '../pages/general/Home.jsx'
import Saved from '../pages/general/Saved.jsx'
import Createfoodpartner from '../pages/food-partner/createfoodpartner.jsx';
import Profile from '../pages/food-partner/profile.jsx';
import UserProfile from '../pages/general/UserProfile.jsx';
import Orders from '../pages/general/Orders.jsx'; // Add the user's order-status page to the app routes.

const appRouter = () => {
  return (
    <div>
        <Router>
            <Routes>
                 <Route path="/user/register" element={ <UserRegister/>} />
                 <Route path="/user/login" element={<UserLogin/>} />
                 <Route path="/user/profile" element={<UserProfile/>} />
                 <Route path="/user/orders" element={<Orders/>} />
                 <Route path="/food-partner/register" element ={<PartnerRegister/>} />
                 <Route path="/food-partner/login" element = {<PartnerLogin/>} />
                 <Route path="/" element = {<Home/>} />
                 <Route path="/saved" element = {<Saved/>} />
                 <Route path="/createfoodpartner" element={<Createfoodpartner/>} />
                 <Route path = "/food-partner/:id" element={<Profile/>} />

            </Routes>
        </Router>
    </div>
  )
}

export default appRouter
