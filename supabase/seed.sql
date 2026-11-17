insert into public.packages(slug,title,region,state,price_minor) values
('spiti','Spiti, the road less taken','North India','published',2890000),
('kerala','A little slower in Kerala','South India','published',1890000),
('meghalaya','Find your wild in Meghalaya','North East India','published',2490000),
('bali','Bali, beyond the postcard','International','published',4290000)
on conflict(slug) do nothing;

-- Canonical workspace catalogue; synthetic, separate from the legacy public prototype.
insert into leo.packages(slug,title,state) values
('spiti','Spiti, the road less taken','published'),
('kerala','A little slower in Kerala','published'),
('meghalaya','Find your wild in Meghalaya','published'),
('bali','Bali, beyond the postcard','published')
on conflict(slug) do nothing;

-- Illustrative catalogue metadata; initialise only empty synthetic seed descriptions.
update leo.packages p set region=x.region,tag=x.tag,duration_days=x.days,price_minor=x.price,group_style=x.group_style,description=x.description,image_url=x.image
from(values
('spiti','North India','BULLET EXPEDITION',8,2890000,'12 explorers','A sample mountain road journey shaped around open landscapes and time together. Route, accommodation, riding requirements and inclusions will be confirmed in your dated quote. Website prices are illustrative starting estimates.','https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=85'),
('kerala','South India','NATURE & SLOW LIVING',5,1890000,'Private journey','A sample private journey through Kerala at a gentler pace. Share your preferred balance of backwaters, hills and coast; the team will prepare a detailed proposal. Accommodation and transport are confirmed only in your quote.','https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=85'),
('meghalaya','North East India','OFFBEAT ADVENTURE',6,2490000,'10 explorers','A sample adventure designed around a quieter connection with the landscape. Tell us your dates, walking experience and group preferences. Routes, access, activity suitability and inclusions require confirmation before booking.','https://images.unsplash.com/photo-1518002054494-3a6f94352e9d?auto=format&fit=crop&w=1000&q=85'),
('bali','International','ISLAND ESCAPE',6,4290000,'Private journey','A sample island escape with room for your own pace. The team can discuss the right mix of scenery, culture and time to unwind. Flights, entry requirements and other inclusions are subject to the approved individual quote.','https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=85')
)x(slug,region,tag,days,price,group_style,description,image)where p.slug=x.slug and p.description='';
