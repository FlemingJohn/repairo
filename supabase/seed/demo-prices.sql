update spare_parts as part
set part_price_rupees = demo.part_price_rupees,
    visit_charge_rupees = demo.visit_charge_rupees
from (values
  ('air_conditioner', 'no_part', 0, 399),
  ('air_conditioner', 'temperature_sensor', 850, 399),
  ('air_conditioner', 'capacitor', 450, 399),
  ('air_conditioner', 'control_board', 3800, 399),
  ('air_conditioner', 'gas_refill', 2500, 399),
  ('air_conditioner', 'fan_motor', 2200, 399),
  ('refrigerator', 'no_part', 0, 349),
  ('refrigerator', 'thermostat', 650, 349),
  ('refrigerator', 'defrost_heater', 900, 349),
  ('refrigerator', 'compressor_relay', 350, 349),
  ('refrigerator', 'door_gasket', 1200, 349),
  ('refrigerator', 'control_board', 2900, 349),
  ('washing_machine', 'no_part', 0, 349),
  ('washing_machine', 'drain_pump', 1100, 349),
  ('washing_machine', 'inlet_valve', 650, 349),
  ('washing_machine', 'door_lock', 750, 349),
  ('washing_machine', 'drive_belt', 300, 349),
  ('washing_machine', 'control_board', 2800, 349),
  ('television', 'no_part', 0, 299),
  ('television', 'power_board', 1800, 299),
  ('television', 'backlight_strip', 1500, 299),
  ('television', 'main_board', 3200, 299),
  ('television', 'panel', 9500, 299),
  ('inverter', 'no_part', 0, 299),
  ('inverter', 'battery', 9000, 299),
  ('inverter', 'cooling_fan', 350, 299),
  ('inverter', 'control_board', 2600, 299),
  ('inverter', 'fuse', 50, 299)
) as demo (appliance_type, part_key, part_price_rupees, visit_charge_rupees)
where part.appliance_type = demo.appliance_type
  and part.part_key = demo.part_key;
